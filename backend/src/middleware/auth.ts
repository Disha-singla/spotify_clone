import { NextFunction, Request, Response } from "express";
import { verifyAccessToken } from "../utils/tokens";
import { AppError } from "./error";
import { prisma } from "../config/prisma";

export interface AuthedRequest extends Request {
  user?: { id: string; role: "USER" | "ARTIST" | "ADMIN" };
}

export function requireAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return next(new AppError("Missing or invalid Authorization header", 401));
  }

  const token = header.slice("Bearer ".length);

  let payload: ReturnType<typeof verifyAccessToken>;
  try {
    payload = verifyAccessToken(token);
  } catch {
    return next(new AppError("Invalid or expired access token", 401));
  }

  // A banned user's access token is otherwise still cryptographically
  // valid until it expires — this check is what actually stops them,
  // rather than relying on the ban only blocking future logins.
  // This DB lookup is wrapped in its own promise chain (not a try/catch
  // around await) so a failure here becomes a genuine 500 via next(err),
  // rather than either an unhandled rejection (Express 4 doesn't auto-catch
  // async middleware) or a misleading "invalid token" error.
  prisma.user
    .findUnique({ where: { id: payload.sub }, select: { isBanned: true } })
    .then((user: { isBanned: boolean } | null) => {
      if (!user) return next(new AppError("User not found", 401));
      if (user.isBanned) return next(new AppError("This account has been suspended", 403));
      req.user = { id: payload.sub, role: payload.role };
      return next();
    })
    .catch(next);
}

export function requireRole(...roles: Array<"USER" | "ARTIST" | "ADMIN">) {
  return (req: AuthedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) return next(new AppError("Unauthenticated", 401));
    if (!roles.includes(req.user.role)) return next(new AppError("Forbidden", 403));
    return next();
  };
}

/** Attaches req.user if a valid token is present, but never rejects. */
export function optionalAuth(req: AuthedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) return next();

  try {
    const payload = verifyAccessToken(header.slice("Bearer ".length));
    req.user = { id: payload.sub, role: payload.role };
  } catch {
    // ignore invalid/expired token — treat as anonymous
  }
  return next();
}
