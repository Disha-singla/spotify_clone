import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";

export const listArtists = asyncHandler(async (_req, res) => {
  const artists = await prisma.artist.findMany({ orderBy: { name: "asc" } });
  res.json({ artists });
});

export const getArtist = asyncHandler(async (req, res) => {
  const artist = await prisma.artist.findUnique({
    where: { id: req.params.id },
    include: { albums: true, songs: { include: { album: true } } },
  });
  if (!artist) throw new AppError("Artist not found", 404);
  res.json({ artist });
});
