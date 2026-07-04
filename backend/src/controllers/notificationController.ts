import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";

const PAGE_SIZE = 30;

export const listNotifications = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const [notifications, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
    }),
    prisma.notification.count({ where: { userId: req.user.id, read: false } }),
  ]);

  res.json({ notifications, unreadCount });
});

export const markNotificationRead = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  const notification = await prisma.notification.findUnique({ where: { id: req.params.id } });
  if (!notification || notification.userId !== req.user.id) {
    throw new AppError("Notification not found", 404);
  }

  await prisma.notification.update({ where: { id: req.params.id }, data: { read: true } });
  res.status(204).send();
});

export const markAllNotificationsRead = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);

  await prisma.notification.updateMany({
    where: { userId: req.user.id, read: false },
    data: { read: true },
  });
  res.status(204).send();
});
