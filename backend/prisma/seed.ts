import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { faker } from "@faker-js/faker";

const prisma = new PrismaClient();

/**
 * SEED ARCHITECTURE
 * -----------------
 * 1. Fixed, deterministic accounts (demo/admin) — always upserted by email,
 *    so re-running the script never duplicates or breaks these.
 * 2. A "bulk demo dataset" (artists/albums/songs/users/playlists + activity
 *    data) — this is randomly generated (via @faker-js/faker, with a fixed
 *    seed for reproducible-looking data across runs) but only generated
 *    ONCE. Idempotency for this part works by checking whether the bulk
 *    dataset already exists (artist count >= TARGET) before generating —
 *    a second `npm run prisma:seed` on an already-seeded database is a
 *    fast no-op for the bulk part, and still safely re-upserts the fixed
 *    accounts. Pass --force to wipe and regenerate the bulk dataset.
 *
 * Real audio: only 8 real, playable mp3 files ship with this project
 * (frontend/public/audio/song1.mp3..song8.mp3). 250+ songs is far more than
 * 8 distinct audio files, so songs cycle through the 8 real files rather
 * than pointing at files that don't exist — every song is still genuinely
 * playable, just not every song has unique audio. Cover art uses
 * deterministic picsum.photos seed URLs (real images, not broken links).
 */

const FORCE = process.argv.includes("--force");

const TARGET_ARTISTS = 30;
const TARGET_ALBUMS = 60;
const TARGET_SONGS = 260;
const TARGET_USERS = 55; // + demo + admin = 57 total
const TARGET_PLAYLISTS = 110;
const REAL_AUDIO_FILE_COUNT = 8;

const GENRES = [
  "Synth-pop", "Lo-fi", "Indie Rock", "Hip-Hop", "R&B", "Electronic",
  "Jazz", "Acoustic", "Ambient", "House", "Folk", "Pop",
];

faker.seed(42); // reproducible-looking output across runs/environments

async function wipeBulkData() {
  console.log("--force: wiping existing bulk dataset (fixed demo/admin accounts are preserved)...");
  // Delete in FK-safe order (children before parents). Fixed accounts and
  // anything referencing ONLY them (e.g. their own liked songs) get swept
  // up too, but are re-created identically right after by the seed logic.
  await prisma.$transaction([
    prisma.report.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.history.deleteMany(),
    prisma.likedSong.deleteMany(),
    prisma.savedAlbum.deleteMany(),
    prisma.artistFollow.deleteMany(),
    prisma.follow.deleteMany(),
    prisma.playlistSong.deleteMany(),
    prisma.playlist.deleteMany(),
    prisma.song.deleteMany(),
    prisma.album.deleteMany(),
    prisma.artist.deleteMany(),
    // Wipe all non-fixed users (keep demo@example.com / admin@example.com).
    prisma.user.deleteMany({ where: { email: { notIn: ["demo@example.com", "admin@example.com"] } } }),
  ]);
}

async function main() {
  const passwordHash = await bcrypt.hash("Password123!", 12);

  // ── 1. Fixed accounts — always upserted, never duplicated ──────────
  const demoUser = await prisma.user.upsert({
    where: { email: "demo@example.com" },
    update: {},
    create: { email: "demo@example.com", username: "demo", displayName: "Demo User", passwordHash },
  });

  const admin = await prisma.user.upsert({
    where: { email: "admin@example.com" },
    update: {},
    create: { email: "admin@example.com", username: "admin", displayName: "Admin", passwordHash, role: "ADMIN" },
  });

  if (FORCE) await wipeBulkData();

  const existingArtistCount = await prisma.artist.count();
  if (existingArtistCount >= TARGET_ARTISTS) {
    console.log(
      `Bulk dataset already present (${existingArtistCount} artists >= target ${TARGET_ARTISTS}) — skipping bulk generation. Re-run with --force to wipe and regenerate.`
    );
    console.log("Seed complete (fixed accounts only re-verified):", { demo: demoUser.email, admin: admin.email });
    return;
  }

  console.log(`Generating bulk dataset: ${TARGET_ARTISTS} artists, ${TARGET_ALBUMS} albums, ${TARGET_SONGS} songs, ${TARGET_USERS} users, ${TARGET_PLAYLISTS} playlists...`);

  // ── 2. Artists ───────────────────────────────────────────────────────
  const artists = [];
  for (let i = 0; i < TARGET_ARTISTS; i++) {
    const name = faker.music.artist ? faker.music.artist() : faker.person.fullName();
    artists.push(
      await prisma.artist.create({
        data: {
          name,
          bio: faker.lorem.sentence({ min: 8, max: 18 }),
          imageUrl: `https://picsum.photos/seed/artist-${i}/400/400`,
        },
      })
    );
  }

  // ── 3. Albums — distributed across artists ──────────────────────────
  const albums = [];
  for (let i = 0; i < TARGET_ALBUMS; i++) {
    const artist = artists[i % artists.length];
    albums.push(
      await prisma.album.create({
        data: {
          title: faker.music.album ? faker.music.album() : faker.word.words({ count: { min: 1, max: 3 } }),
          artistId: artist.id,
          coverUrl: `https://picsum.photos/seed/album-${i}/500/500`,
          featured: i < 8, // first 8 albums flagged featured, for admin "manage featured" to have real data
          releaseAt: faker.date.past({ years: 8 }),
        },
      })
    );
  }

  // ── 4. Songs — distributed across albums, cycling through the 8 real audio files ──
  const genreForAlbum = new Map(albums.map((a) => [a.id, faker.helpers.arrayElement(GENRES)]));
  const songData = [];
  for (let i = 0; i < TARGET_SONGS; i++) {
    const album = albums[i % albums.length];
    songData.push({
      title: faker.music.songName ? faker.music.songName() : faker.lorem.words({ min: 2, max: 4 }),
      durationMs: faker.number.int({ min: 120_000, max: 300_000 }),
      audioUrl: `/audio/song${(i % REAL_AUDIO_FILE_COUNT) + 1}.mp3`,
      artistId: album.artistId,
      albumId: album.id,
      genre: genreForAlbum.get(album.id),
      playCount: faker.number.int({ min: 0, max: 50_000 }),
    });
  }
  await prisma.song.createMany({ data: songData });
  // Explicit `as` annotation: with a real `prisma generate` run this infers
  // fine as Song[] on its own; it's only needed in an environment (like
  // this sandbox) where the Prisma client fell back to its untyped `any`
  // stub, which trips up @faker-js/faker's generic inference downstream.
  const songs = (await prisma.song.findMany({ orderBy: { createdAt: "asc" } })) as Array<{ id: string }>;

  // ── 5. Users — realistic random accounts, one shared password for demo convenience ──
  const users = [demoUser, admin];
  const usedUsernames = new Set([demoUser.username, admin.username]);
  for (let i = 0; i < TARGET_USERS; i++) {
    let username = faker.internet.username().toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 20);
    while (usedUsernames.has(username)) {
      username = `${username}${faker.number.int({ min: 1, max: 9999 })}`.slice(0, 24);
    }
    usedUsernames.add(username);

    users.push(
      await prisma.user.create({
        data: {
          email: faker.internet.email({ firstName: username }).toLowerCase(),
          username,
          displayName: faker.person.fullName(),
          passwordHash,
          bio: faker.datatype.boolean(0.6) ? faker.lorem.sentence() : null,
          emailVerified: faker.datatype.boolean(0.8),
          role: faker.helpers.weightedArrayElement([
            { value: "USER", weight: 90 },
            { value: "ARTIST", weight: 10 },
          ]),
        },
      })
    );
  }
  const regularUsers = users.filter((u) => u.email !== "admin@example.com");

  // ── 6. Playlists — varied ownership and visibility ──────────────────
  const playlists = [];
  for (let i = 0; i < TARGET_PLAYLISTS; i++) {
    const owner = faker.helpers.arrayElement(regularUsers);
    playlists.push(
      await prisma.playlist.create({
        data: {
          title: faker.helpers.arrayElement(["Chill Vibes", "Workout Mix", "Late Night Drive", "Focus Flow", "Throwback Hits", "Road Trip", "Study Session", "Weekend Energy"]) +
            (faker.datatype.boolean(0.3) ? ` ${faker.number.int({ min: 2, max: 99 })}` : ""),
          description: faker.datatype.boolean(0.5) ? faker.lorem.sentence() : null,
          isPublic: faker.datatype.boolean(0.75),
          ownerId: owner.id,
          coverUrl: faker.datatype.boolean(0.4) ? `https://picsum.photos/seed/playlist-${i}/500/500` : null,
        },
      })
    );
  }

  // Add 5-20 random songs to each playlist (unique per playlist, ordered).
  for (const playlist of playlists) {
    const trackCount = faker.number.int({ min: 5, max: 20 });
    const chosenSongs = faker.helpers.arrayElements(songs, trackCount);
    await prisma.playlistSong.createMany({
      data: chosenSongs.map((song, position) => ({ playlistId: playlist.id, songId: song.id, position })),
      skipDuplicates: true,
    });
  }

  // ── 7. Liked songs — each user likes a random handful ────────────────
  const likedSongRows: { userId: string; songId: string }[] = [];
  for (const user of regularUsers) {
    const liked = faker.helpers.arrayElements(songs, faker.number.int({ min: 0, max: 25 }));
    for (const song of liked) likedSongRows.push({ userId: user.id, songId: song.id });
  }
  await prisma.likedSong.createMany({ data: likedSongRows, skipDuplicates: true });

  // ── 8. Saved albums ──────────────────────────────────────────────────
  const savedAlbumRows: { userId: string; albumId: string }[] = [];
  for (const user of regularUsers) {
    const saved = faker.helpers.arrayElements(albums, faker.number.int({ min: 0, max: 6 }));
    for (const album of saved) savedAlbumRows.push({ userId: user.id, albumId: album.id });
  }
  await prisma.savedAlbum.createMany({ data: savedAlbumRows, skipDuplicates: true });

  // ── 9. Follows (user → user) and ArtistFollows (user → artist) ──────
  const followRows: { followerId: string; followedId: string }[] = [];
  for (const user of regularUsers) {
    const following = faker.helpers.arrayElements(
      regularUsers.filter((u) => u.id !== user.id),
      faker.number.int({ min: 0, max: 8 })
    );
    for (const target of following) followRows.push({ followerId: user.id, followedId: target.id });
  }
  await prisma.follow.createMany({ data: followRows, skipDuplicates: true });

  const artistFollowRows: { userId: string; artistId: string }[] = [];
  for (const user of regularUsers) {
    const followedArtists = faker.helpers.arrayElements(artists, faker.number.int({ min: 0, max: 5 }));
    for (const artist of followedArtists) artistFollowRows.push({ userId: user.id, artistId: artist.id });
  }
  await prisma.artistFollow.createMany({ data: artistFollowRows, skipDuplicates: true });

  // ── 10. Listening history ────────────────────────────────────────────
  const historyRows: { userId: string; songId: string; playedAt: Date }[] = [];
  for (const user of regularUsers) {
    const plays = faker.helpers.arrayElements(songs, faker.number.int({ min: 0, max: 40 }));
    for (const song of plays) {
      historyRows.push({ userId: user.id, songId: song.id, playedAt: faker.date.recent({ days: 60 }) });
    }
  }
  await prisma.history.createMany({ data: historyRows });

  // ── 11. Notifications ─────────────────────────────────────────────────
  const notificationRows = regularUsers.flatMap((user) => {
    const count = faker.number.int({ min: 0, max: 4 });
    return Array.from({ length: count }, () => ({
      userId: user.id,
      type: faker.helpers.arrayElement(["NEW_FOLLOWER", "PLAYLIST_LIKE", "SYSTEM"] as const),
      message: faker.helpers.arrayElement([
        "Someone started following you.",
        "Your playlist got a new like.",
        "Welcome to the platform — start building your first playlist!",
      ]),
      read: faker.datatype.boolean(0.5),
    }));
  });
  await prisma.notification.createMany({ data: notificationRows });

  // ── 12. Reports — a realistic handful, some already resolved ────────
  const reportTargets = faker.helpers.arrayElements(playlists, 15);
  const reportRows = reportTargets.map((playlist, i) => ({
    reporterId: faker.helpers.arrayElement(regularUsers).id,
    targetType: "PLAYLIST",
    targetId: playlist.id,
    reason: faker.helpers.arrayElement([
      "Inappropriate playlist title",
      "Copyright concern",
      "Spam content",
      "Misleading description",
    ]),
    resolved: i % 3 === 0,
  }));
  await prisma.report.createMany({ data: reportRows });

  console.log("Seed complete:", {
    artists: artists.length,
    albums: albums.length,
    songs: songs.length,
    users: users.length,
    playlists: playlists.length,
    likedSongRows: likedSongRows.length,
    savedAlbumRows: savedAlbumRows.length,
    followRows: followRows.length,
    artistFollowRows: artistFollowRows.length,
    historyRows: historyRows.length,
    notificationRows: notificationRows.length,
    reportRows: reportRows.length,
    demo: demoUser.email,
    admin: admin.email,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
