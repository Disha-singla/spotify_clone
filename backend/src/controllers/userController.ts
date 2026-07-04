import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";
import { deleteImage, uploadImageBuffer } from "../services/cloudinaryService";
import { emitToUser } from "../realtime/socket";

const publicUserSelect = {
  id: true,
  username: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  role: true,
  createdAt: true,
} as const;

export const getUserByUsername = asyncHandler(async (req: AuthedRequest, res) => {
  const { username } = req.params;

  const user = await prisma.user.findUnique({
    where: { username },
    select: {
      ...publicUserSelect,
      _count: { select: { followers: true, following: true, playlists: true } },
    },
  });
  if (!user) throw new AppError("User not found", 404);

  let isFollowing = false;
  if (req.user && req.user.id !== user.id) {
    const follow = await prisma.follow.findUnique({
      where: { followerId_followedId: { followerId: req.user.id, followedId: user.id } },
    });
    isFollowing = !!follow;
  }

  res.json({
    user: {
      ...user,
      followerCount: user._count.followers,
      followingCount: user._count.following,
      playlistCount: user._count.playlists,
      isFollowing,
      isSelf: req.user?.id === user.id,
    },
  });
});

const updateProfileSchema = z.object({
  displayName: z.string().min(1).max(60).optional(),
  bio: z.string().max(300).nullable().optional(),
});

export const updateProfile = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const data = updateProfileSchema.parse(req.body);

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data,
    select: publicUserSelect,
  });

  res.json({ user });
});

const settingsSchema = z.object({
  theme: z.enum(["dark", "light"]).optional(),
  autoplay: z.boolean().optional(),
  explicitContent: z.boolean().optional(),
  emailNotifications: z.boolean().optional(),
});

export const updateSettings = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const patch = settingsSchema.parse(req.body);

  const existing = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { preferences: true },
  });
  if (!existing) throw new AppError("User not found", 404);

  const merged = { ...(existing.preferences as object), ...patch };

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { preferences: merged },
    select: { preferences: true },
  });

  res.json({ settings: user.preferences });
});

export const getSettings = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { preferences: true },
  });
  if (!user) throw new AppError("User not found", 404);
  res.json({ settings: user.preferences });
});

const AVATAR_PUBLIC_ID_PREFIX = "spotify-clone/avatars/";

export const uploadAvatar = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const file = (req as unknown as { file?: Express.Multer.File }).file;
  if (!file) throw new AppError("No image file provided (field name: avatar)", 400);

  const current = await prisma.user.findUnique({ where: { id: req.user.id }, select: { avatarUrl: true } });

  const { url } = await uploadImageBuffer(file.buffer, "avatars");

  const user = await prisma.user.update({
    where: { id: req.user.id },
    data: { avatarUrl: url },
    select: publicUserSelect,
  });

  // Best-effort cleanup of the previous avatar so Cloudinary storage doesn't grow unbounded.
  if (current?.avatarUrl?.includes(AVATAR_PUBLIC_ID_PREFIX)) {
    const publicId = current.avatarUrl.split("/upload/")[1]?.replace(/\.[a-z]+$/i, "");
    if (publicId) deleteImage(publicId).catch(() => undefined);
  }

  res.json({ user });
});

export const followUser = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { username } = req.params;

  const [target, follower] = await Promise.all([
    prisma.user.findUnique({ where: { username } }),
    prisma.user.findUnique({ where: { id: req.user.id }, select: { displayName: true } }),
  ]);
  if (!target) throw new AppError("User not found", 404);
  if (target.id === req.user.id) throw new AppError("You can't follow yourself", 400);

  await prisma.follow.upsert({
    where: { followerId_followedId: { followerId: req.user.id, followedId: target.id } },
    create: { followerId: req.user.id, followedId: target.id },
    update: {},
  });

  const notification = await prisma.notification.create({
    data: {
      userId: target.id,
      type: "NEW_FOLLOWER",
      message: `${follower?.displayName ?? "Someone"} started following you`,
    },
  });

  emitToUser(target.id, "notification", notification);

  res.status(204).send();
});

export const unfollowUser = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const { username } = req.params;

  const target = await prisma.user.findUnique({ where: { username } });
  if (!target) throw new AppError("User not found", 404);

  await prisma.follow
    .delete({ where: { followerId_followedId: { followerId: req.user.id, followedId: target.id } } })
    .catch(() => undefined); // idempotent: unfollowing a non-followed user is a no-op, not an error

  res.status(204).send();
});
