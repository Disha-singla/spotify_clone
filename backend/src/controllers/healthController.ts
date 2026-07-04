import { Request, Response } from "express";
import { prisma } from "../config/prisma";

const startedAt = Date.now();

/**
 * Liveness probe — answers "is the process up and able to respond at all?"
 * Deliberately does NOT touch the database: a slow/unavailable DB should
 * cause /ready to fail (so orchestrators stop routing traffic here) without
 * also failing liveness (which would cause an unnecessary process restart).
 */
export function health(_req: Request, res: Response) {
  res.status(200).json({
    status: "ok",
    uptimeSeconds: Math.round((Date.now() - startedAt) / 1000),
    timestamp: new Date().toISOString(),
  });
}

/**
 * Readiness probe — answers "can this instance actually serve real
 * requests right now?" by checking the one hard external dependency, the
 * database. Used by orchestrators/load balancers to gate traffic during
 * startup and to pull an instance out of rotation if its DB connection
 * drops, without killing the process the way a failed liveness check would.
 */
export async function ready(_req: Request, res: Response) {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: "ready", database: "up" });
  } catch (err) {
    res.status(503).json({
      status: "not ready",
      database: "down",
      error: err instanceof Error ? err.message : "unknown error",
    });
  }
}
