import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";
import { uploadImageBuffer } from "../services/cloudinaryService";

async function getOwnedPlaylistOrThrow(playlistId: string, userId: string) {
  const playlist = await prisma.playlist.findUnique({ where: { id: playlistId } });
  if (!playlist) throw new AppError("Playlist not found", 404);
  if (playlist.ownerId !== userId) throw new AppError("You don't own this playlist", 403);
  return playlist;
}

const createPlaylistSchema = z.object({
  title: z.string().min(1).max(100),
  description: z.string().max(300).optional(),
  isPublic: z.boolean().default(true),
});

export const createPlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const data = createPlaylistSchema.parse(req.body);

  const playlist = await prisma.playlist.create({
    data: { ...data, ownerId: req.user.id },
  });

  res.status(201).json({ playlist });
});

export const getPlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  const { id } = req.params;

  const playlist = await prisma.playlist.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
      songs: {
        orderBy: { position: "asc" },
        include: { song: { include: { artist: true, album: true } } },
      },
    },
  });
  if (!playlist) throw new AppError("Playlist not found", 404);

  const isOwner = req.user?.id === playlist.ownerId;
  if (!playlist.isPublic && !isOwner) {
    throw new AppError("This playlist is private", 403);
  }

  res.json({ playlist: { ...playlist, isOwner } });
});

export const listUserPlaylists = asyncHandler(async (req: AuthedRequest, res) => {
  const { username } = req.params;
  const owner = await prisma.user.findUnique({ where: { username } });
  if (!owner) throw new AppError("User not found", 404);

  const isSelf = req.user?.id === owner.id;

  const playlists = await prisma.playlist.findMany({
    where: { ownerId: owner.id, ...(isSelf ? {} : { isPublic: true }) },
    orderBy: { updatedAt: "desc" },
    include: { _count: { select: { songs: true } } },
  });

  res.json({ playlists });
});

const updatePlaylistSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(300).nullable().optional(),
  isPublic: z.boolean().optional(),
});

export const updatePlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);
  const data = updatePlaylistSchema.parse(req.body);

  const playlist = await prisma.playlist.update({ where: { id: req.params.id }, data });
  res.json({ playlist });
});

export const deletePlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);

  await prisma.playlist.delete({ where: { id: req.params.id } });
  res.status(204).send();
});

export const uploadPlaylistCover = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);

  const file = (req as unknown as { file?: Express.Multer.File }).file;
  if (!file) throw new AppError("No image file provided (field name: cover)", 400);

  const { url } = await uploadImageBuffer(file.buffer, "playlist-covers");
  const playlist = await prisma.playlist.update({ where: { id: req.params.id }, data: { coverUrl: url } });

  res.json({ playlist });
});

const addSongSchema = z.object({ songId: z.string().uuid() });

export const addSongToPlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);
  const { songId } = addSongSchema.parse(req.body);

  const song = await prisma.song.findUnique({ where: { id: songId } });
  if (!song) throw new AppError("Song not found", 404);

  const existing = await prisma.playlistSong.findUnique({
    where: { playlistId_songId: { playlistId: req.params.id, songId } },
  });
  if (existing) throw new AppError("Song is already in this playlist", 409);

  const last = await prisma.playlistSong.findFirst({
    where: { playlistId: req.params.id },
    orderBy: { position: "desc" },
  });
  const nextPosition = (last?.position ?? -1) + 1;

  const playlistSong = await prisma.playlistSong.create({
    data: { playlistId: req.params.id, songId, position: nextPosition },
    include: { song: { include: { artist: true, album: true } } },
  });

  await prisma.playlist.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });

  res.status(201).json({ playlistSong });
});

export const removeSongFromPlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);
  const { songId } = req.params;

  await prisma.playlistSong
    .delete({ where: { playlistId_songId: { playlistId: req.params.id, songId } } })
    .catch(() => {
      throw new AppError("Song is not in this playlist", 404);
    });

  await prisma.playlist.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });
  res.status(204).send();
});

const reorderSchema = z.object({
  songIds: z.array(z.string().uuid()).min(1),
});

export const reorderPlaylist = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await getOwnedPlaylistOrThrow(req.params.id, req.user.id);
  const { songIds } = reorderSchema.parse(req.body);

  const current = await prisma.playlistSong.findMany({ where: { playlistId: req.params.id } });
  const currentIds = new Set(current.map((s: { songId: string }) => s.songId));
  if (songIds.length !== current.length || !songIds.every((id) => currentIds.has(id))) {
    throw new AppError("songIds must be exactly the current set of songs in this playlist", 400);
  }

  await prisma.$transaction(
    songIds.map((songId, index) =>
      prisma.playlistSong.update({
        where: { playlistId_songId: { playlistId: req.params.id, songId } },
        data: { position: index },
      })
    )
  );

  res.status(204).send();
});
