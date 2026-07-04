import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";

const listSchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const listAlbums = asyncHandler(async (req, res) => {
  const { q, page, pageSize } = listSchema.parse(req.query);

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { artist: { name: { contains: q, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [albums, total] = await Promise.all([
    prisma.album.findMany({
      where,
      include: { artist: true, _count: { select: { songs: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.album.count({ where }),
  ]);

  res.json({ albums, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const getAlbum = asyncHandler(async (req, res) => {
  const album = await prisma.album.findUnique({
    where: { id: req.params.id },
    include: {
      artist: true,
      songs: { include: { artist: true, album: true }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!album) throw new AppError("Album not found", 404);
  res.json({ album });
});
