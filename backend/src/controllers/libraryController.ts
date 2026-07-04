import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";

const HISTORY_MAX_PER_USER = 200;

// ── Liked songs ──────────────────────────────────────────────────────

export const listLikedSongs = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const likes = await prisma.likedSong.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: { song: { include: { artist: true, album: true } } },
  });

  res.json({ songs: likes.map((l: { song: unknown; createdAt: Date }) => ({ ...(l.song as object), likedAt: l.createdAt })) });
});

export const likeSong = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { songId } = req.params;

  const song = await prisma.song.findUnique({ where: { id: songId } });
  if (!song) throw new AppError("Song not found", 404);

  await prisma.likedSong.upsert({
    where: { userId_songId: { userId: req.user.id, songId } },
    create: { userId: req.user.id, songId },
    update: {},
  });

  res.status(204).send();
});

export const unlikeSong = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { songId } = req.params;

  await prisma.likedSong
    .delete({ where: { userId_songId: { userId: req.user.id, songId } } })
    .catch(() => undefined); // idempotent

  res.status(204).send();
});

// ── Saved albums ─────────────────────────────────────────────────────

export const listSavedAlbums = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const saved = await prisma.savedAlbum.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: { album: { include: { artist: true } } },
  });

  res.json({ albums: saved.map((s: { album: unknown; createdAt: Date }) => ({ ...(s.album as object), savedAt: s.createdAt })) });
});

export const saveAlbum = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { albumId } = req.params;

  const album = await prisma.album.findUnique({ where: { id: albumId } });
  if (!album) throw new AppError("Album not found", 404);

  await prisma.savedAlbum.upsert({
    where: { userId_albumId: { userId: req.user.id, albumId } },
    create: { userId: req.user.id, albumId },
    update: {},
  });

  res.status(204).send();
});

export const unsaveAlbum = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { albumId } = req.params;

  await prisma.savedAlbum
    .delete({ where: { userId_albumId: { userId: req.user.id, albumId } } })
    .catch(() => undefined);

  res.status(204).send();
});

// ── Followed artists (reuses ArtistFollow from Milestone 5's schema) ──

export const listFollowedArtists = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const follows = await prisma.artistFollow.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: "desc" },
    include: { artist: true },
  });

  res.json({ artists: follows.map((f: { artist: unknown; createdAt: Date }) => ({ ...(f.artist as object), followedAt: f.createdAt })) });
});

export const followArtist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { artistId } = req.params;

  const artist = await prisma.artist.findUnique({ where: { id: artistId } });
  if (!artist) throw new AppError("Artist not found", 404);

  await prisma.artistFollow.upsert({
    where: { userId_artistId: { userId: req.user.id, artistId } },
    create: { userId: req.user.id, artistId },
    update: {},
  });

  res.status(204).send();
});

export const unfollowArtist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { artistId } = req.params;

  await prisma.artistFollow
    .delete({ where: { userId_artistId: { userId: req.user.id, artistId } } })
    .catch(() => undefined);

  res.status(204).send();
});

// ── Listening history ────────────────────────────────────────────────

const recordHistorySchema = z.object({ songId: z.string().uuid() });

export const recordHistory = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { songId } = recordHistorySchema.parse(req.body);

  const song = await prisma.song.findUnique({ where: { id: songId } });
  if (!song) throw new AppError("Song not found", 404);

  await prisma.$transaction([
    prisma.history.create({ data: { userId: req.user.id, songId } }),
    prisma.song.update({ where: { id: songId }, data: { playCount: { increment: 1 } } }),
  ]);

  // Cap history length per user so this table doesn't grow unbounded — keep
  // only the most recent HISTORY_MAX_PER_USER plays.
  const stale = await prisma.history.findMany({
    where: { userId: req.user.id },
    orderBy: { playedAt: "desc" },
    skip: HISTORY_MAX_PER_USER,
    select: { id: true },
  });
  if (stale.length > 0) {
    await prisma.history.deleteMany({ where: { id: { in: stale.map((s: { id: string }) => s.id) } } });
  }

  res.status(204).send();
});

export const listHistory = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const recent = await prisma.history.findMany({
    where: { userId: req.user.id },
    orderBy: { playedAt: "desc" },
    take: 50,
    include: { song: { include: { artist: true, album: true } } },
  });

  // De-duplicate by song, keeping only the most recent play of each.
  const seen = new Set<string>();
  const deduped = recent.filter((h: { songId: string }) => {
    if (seen.has(h.songId)) return false;
    seen.add(h.songId);
    return true;
  });

  res.json({ history: deduped.map((h: { song: unknown; playedAt: Date }) => ({ ...(h.song as object), playedAt: h.playedAt })) });
});
