import { Server as HttpServer } from "http";
import { Server as SocketIOServer, Socket } from "socket.io";
import { env } from "../config/env";
import { verifyAccessToken } from "../utils/tokens";

let io: SocketIOServer | null = null;

interface AuthedSocket extends Socket {
  userId?: string;
}

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  io = new SocketIOServer(httpServer, {
    cors: { origin: env.clientUrl, credentials: true },
  });

  // Auth happens once at handshake, not per-message — a socket that never
  // presents a valid access token is rejected before it can join any room.
  io.use((socket: AuthedSocket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token || typeof token !== "string") {
      return next(new Error("Missing auth token"));
    }
    try {
      const payload = verifyAccessToken(token);
      socket.userId = payload.sub;
      return next();
    } catch {
      return next(new Error("Invalid or expired auth token"));
    }
  });

  io.on("connection", (socket: AuthedSocket) => {
    if (!socket.userId) {
      socket.disconnect(true);
      return;
    }
    // Each user gets a private room — this is how emitToUser reaches every
    // tab/device that user has open without broadcasting to anyone else.
    socket.join(`user:${socket.userId}`);
  });

  return io;
}

/**
 * Push a real-time event to every connected socket for a given user.
 * Safe to call even if that user has no active connection (no-op) or the
 * socket server hasn't been initialized (e.g. in tests) — callers should
 * never have to guard against real-time delivery failing.
 */
export function emitToUser(userId: string, event: string, payload: unknown): void {
  io?.to(`user:${userId}`).emit(event, payload);
}
