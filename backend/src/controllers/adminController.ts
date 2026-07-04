import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";

const paginationSchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

// ── Users ────────────────────────────────────────────────────────────

export const listUsers = asyncHandler(async (req, res) => {
  const { q, page, pageSize } = paginationSchema.parse(req.query);

  const where = q
    ? {
        OR: [
          { email: { contains: q, mode: "insensitive" as const } },
          { username: { contains: q, mode: "insensitive" as const } },
          { displayName: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        email: true,
        username: true,
        displayName: true,
        role: true,
        isBanned: true,
        emailVerified: true,
        createdAt: true,
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.user.count({ where }),
  ]);

  res.json({ users, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

const updateUserSchema = z.object({
  role: z.enum(["USER", "ARTIST", "ADMIN"]).optional(),
  isBanned: z.boolean().optional(),
});

export const updateUser = asyncHandler(async (req: AuthedRequest, res) => {
  if (req.params.id === req.user?.id) {
    throw new AppError("You can't change your own role or ban status", 400);
  }

  const data = updateUserSchema.parse(req.body);
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data,
    select: { id: true, email: true, username: true, role: true, isBanned: true },
  });

  // Banning revokes all active sessions immediately, rather than waiting for
  // their current access token to expire and requireAuth to catch it.
  if (data.isBanned) {
    await prisma.session.updateMany({ where: { userId: user.id }, data: { revoked: true } });
  }

  res.json({ user });
});

export const deleteUser = asyncHandler(async (req: AuthedRequest, res) => {
  if (req.params.id === req.user?.id) {
    throw new AppError("You can't delete your own account here — use /auth/account", 400);
  }
  await prisma.user.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

// ── Content: songs / artists / albums / playlists ──────────────────────

const songSchema = z.object({
  title: z.string().min(1).max(200),
  durationMs: z.number().int().positive(),
  audioUrl: z.string().min(1),
  genre: z.string().optional(),
  artistId: z.string().uuid(),
  albumId: z.string().uuid().optional(),
});

export const createSong = asyncHandler(async (req, res) => {
  const data = songSchema.parse(req.body);
  const song = await prisma.song.create({ data, include: { artist: true, album: true } });
  res.status(201).json({ song });
});

export const updateSong = asyncHandler(async (req, res) => {
  const data = songSchema.partial().parse(req.body);
  const song = await prisma.song.update({
    where: { id: req.params.id },
    data,
    include: { artist: true, album: true },
  });
  res.json({ song });
});

export const deleteSong = asyncHandler(async (req, res) => {
  await prisma.song.delete({ where: { id: req.params.id } }).catch(() => {
    throw new AppError("Song not found", 404);
  });
  res.status(204).send();
});

const artistSchema = z.object({
  name: z.string().min(1).max(100),
  bio: z.string().max(1000).optional(),
  imageUrl: z.string().optional(),
});

export const createArtist = asyncHandler(async (req, res) => {
  const data = artistSchema.parse(req.body);
  const artist = await prisma.artist.create({ data });
  res.status(201).json({ artist });
});

export const updateArtist = asyncHandler(async (req, res) => {
  const data = artistSchema.partial().parse(req.body);
  const artist = await prisma.artist.update({ where: { id: req.params.id }, data });
  res.json({ artist });
});

export const deleteArtist = asyncHandler(async (req, res) => {
  await prisma.artist.delete({ where: { id: req.params.id } }).catch(() => {
    throw new AppError("Artist not found", 404);
  });
  res.status(204).send();
});

const albumSchema = z.object({
  title: z.string().min(1).max(200),
  coverUrl: z.string().optional(),
  artistId: z.string().uuid(),
  featured: z.boolean().optional(),
});

export const createAlbum = asyncHandler(async (req, res) => {
  const data = albumSchema.parse(req.body);
  const album = await prisma.album.create({ data, include: { artist: true } });
  res.status(201).json({ album });
});

export const updateAlbum = asyncHandler(async (req, res) => {
  const data = albumSchema.partial().parse(req.body);
  const album = await prisma.album.update({
    where: { id: req.params.id },
    data,
    include: { artist: true },
  });
  res.json({ album });
});

export const deleteAlbum = asyncHandler(async (req, res) => {
  await prisma.album.delete({ where: { id: req.params.id } }).catch(() => {
    throw new AppError("Album not found", 404);
  });
  res.status(204).send();
});

export const listAllPlaylists = asyncHandler(async (req, res) => {
  const { q, page, pageSize } = paginationSchema.parse(req.query);

  const where = q ? { title: { contains: q, mode: "insensitive" as const } } : {};

  const [playlists, total] = await Promise.all([
    prisma.playlist.findMany({
      where,
      include: {
        owner: { select: { username: true, displayName: true } },
        _count: { select: { songs: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.playlist.count({ where }),
  ]);

  res.json({ playlists, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

// Moderation delete — bypasses the ownership check regular users are
// subject to in playlistController, since an admin isn't the owner.
export const deletePlaylistAsAdmin = asyncHandler(async (req, res) => {
  await prisma.playlist.delete({ where: { id: req.params.id } }).catch(() => {
    throw new AppError("Playlist not found", 404);
  });
  res.status(204).send();
});

// ── Reports ──────────────────────────────────────────────────────────

export const listReports = asyncHandler(async (req, res) => {
  const { page, pageSize } = paginationSchema.parse(req.query);

  const [reports, total] = await Promise.all([
    prisma.report.findMany({
      include: { reporter: { select: { username: true, displayName: true } } },
      orderBy: [{ resolved: "asc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.report.count(),
  ]);

  res.json({ reports, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const report = await prisma.report.update({
    where: { id: req.params.id },
    data: { resolved: true },
  });
  res.json({ report });
});

// ── Analytics ────────────────────────────────────────────────────────

export const getAnalytics = asyncHandler(async (_req, res) => {
  const [userCount, songCount, albumCount, artistCount, playlistCount, totalPlays, unresolvedReports] =
    await Promise.all([
      prisma.user.count(),
      prisma.song.count(),
      prisma.album.count(),
      prisma.artist.count(),
      prisma.playlist.count(),
      prisma.history.count(),
      prisma.report.count({ where: { resolved: false } }),
    ]);

  const topSongs = await prisma.song.findMany({
    orderBy: { playCount: "desc" },
    take: 5,
    include: { artist: true },
  });

  res.json({
    userCount,
    songCount,
    albumCount,
    artistCount,
    playlistCount,
    totalPlays,
    unresolvedReports,
    topSongs,
  });
});
