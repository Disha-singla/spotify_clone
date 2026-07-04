import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";

const listSchema = z.object({
  q: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const listSongs = asyncHandler(async (req, res) => {
  const { q, page, pageSize } = listSchema.parse(req.query);

  const where = q
    ? {
        OR: [
          { title: { contains: q, mode: "insensitive" as const } },
          { genre: { contains: q, mode: "insensitive" as const } },
          { artist: { name: { contains: q, mode: "insensitive" as const } } },
        ],
      }
    : {};

  const [songs, total] = await Promise.all([
    prisma.song.findMany({
      where,
      include: { artist: true, album: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    prisma.song.count({ where }),
  ]);

  res.json({ songs, total, page, pageSize, totalPages: Math.ceil(total / pageSize) });
});

export const getSong = asyncHandler(async (req, res) => {
  const song = await prisma.song.findUnique({
    where: { id: req.params.id },
    include: { artist: true, album: true },
  });
  if (!song) throw new AppError("Song not found", 404);
  res.json({ song });
});
