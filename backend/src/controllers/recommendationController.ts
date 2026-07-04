import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";

const SIMILAR_LIMIT = 10;
const PERSONALIZED_LIMIT = 15;

/**
 * "Similar songs" — content-based, not collaborative filtering: same artist
 * or same genre as the seed song, ranked by play count. With a larger
 * catalog this is a reasonable real signal; documented as a heuristic
 * rather than dressed up as ML, since it isn't one.
 */
export const similarSongs = asyncHandler(async (req, res) => {
  const song = await prisma.song.findUnique({ where: { id: req.params.id } });
  if (!song) throw new AppError("Song not found", 404);

  const candidates = await prisma.song.findMany({
    where: {
      id: { not: song.id },
      OR: [{ artistId: song.artistId }, ...(song.genre ? [{ genre: song.genre }] : [])],
    },
    include: { artist: true, album: true },
    orderBy: { playCount: "desc" },
    take: SIMILAR_LIMIT,
  });

  res.json({ songs: candidates });
});

/**
 * "Similar artists" — artists who share at least one genre with the seed
 * artist's catalog, ranked by how many songs they have in the shared genre.
 */
export const similarArtists = asyncHandler(async (req, res) => {
  const artist = await prisma.artist.findUnique({
    where: { id: req.params.id },
    include: { songs: { select: { genre: true } } },
  });
  if (!artist) throw new AppError("Artist not found", 404);

  const genres = [...new Set(artist.songs.map((s: { genre: string | null }) => s.genre).filter(Boolean))];

  if (genres.length === 0) {
    // No genre data to compare on — fall back to other artists generally
    // rather than returning nothing.
    const fallback = await prisma.artist.findMany({
      where: { id: { not: artist.id } },
      take: 5,
    });
    return res.json({ artists: fallback });
  }

  const candidates = await prisma.song.groupBy({
    by: ["artistId"],
    where: { artistId: { not: artist.id }, genre: { in: genres as string[] } },
    _count: { _all: true },
    orderBy: { _count: { artistId: "desc" } },
    take: 5,
  });

  const artistIds = candidates.map((c: { artistId: string }) => c.artistId);
  const artists = await prisma.artist.findMany({ where: { id: { in: artistIds } } });

  return res.json({ artists });
});

/**
 * "For you" — content-based personalization from the user's own signal:
 * genres of their liked songs + recent listens, weighted, recommending
 * unliked songs in their top genres ordered by play count. Falls back to
 * catalog-wide most-played songs for users with no history yet (cold start).
 */
export const forYou = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const [likedSongs, recentHistory] = await Promise.all([
    prisma.likedSong.findMany({ where: { userId: req.user.id }, include: { song: true } }),
    prisma.history.findMany({
      where: { userId: req.user.id },
      orderBy: { playedAt: "desc" },
      take: 50,
      include: { song: true },
    }),
  ]);

  const genreCounts = new Map<string, number>();
  const excludeSongIds = new Set<string>();

  for (const l of likedSongs as { song: { genre: string | null; id: string } }[]) {
    excludeSongIds.add(l.song.id);
    if (l.song.genre) genreCounts.set(l.song.genre, (genreCounts.get(l.song.genre) ?? 0) + 2);
  }
  for (const h of recentHistory as { song: { genre: string | null; id: string } }[]) {
    excludeSongIds.add(h.song.id);
    if (h.song.genre) genreCounts.set(h.song.genre, (genreCounts.get(h.song.genre) ?? 0) + 1);
  }

  const topGenres = [...genreCounts.entries()].sort((a, b) => b[1] - a[1]).map(([g]) => g);

  let songs;
  if (topGenres.length > 0) {
    songs = await prisma.song.findMany({
      where: { genre: { in: topGenres }, id: { notIn: [...excludeSongIds] } },
      include: { artist: true, album: true },
      orderBy: { playCount: "desc" },
      take: PERSONALIZED_LIMIT,
    });
  }

  // Cold start (no liked/played songs yet) or not enough genre-matched
  // results — top the list up with catalog-wide most-played songs.
  if (!songs || songs.length < PERSONALIZED_LIMIT) {
    const alreadyPicked = new Set((songs ?? []).map((s: { id: string }) => s.id));
    const fill = await prisma.song.findMany({
      where: { id: { notIn: [...excludeSongIds, ...alreadyPicked] } },
      include: { artist: true, album: true },
      orderBy: { playCount: "desc" },
      take: PERSONALIZED_LIMIT - (songs?.length ?? 0),
    });
    songs = [...(songs ?? []), ...fill];
  }

  res.json({ songs, basedOn: topGenres });
});
