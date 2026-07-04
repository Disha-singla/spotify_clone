import { z } from "zod";
import { prisma } from "../config/prisma";
import { AppError, asyncHandler } from "../middleware/error";
import { AuthedRequest } from "../middleware/auth";

const createReportSchema = z.object({
  targetType: z.enum(["SONG", "ALBUM", "ARTIST", "PLAYLIST", "USER"]),
  targetId: z.string().uuid(),
  reason: z.string().min(1).max(500),
});

export const createReport = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const data = createReportSchema.parse(req.body);

  const report = await prisma.report.create({
    data: { ...data, reporterId: req.user.id },
  });

  res.status(201).json({ report });
});
