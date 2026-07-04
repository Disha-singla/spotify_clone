import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import pinoHttp from "pino-http";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { errorHandler, notFoundHandler } from "./middleware/error";
import { health, ready } from "./controllers/healthController";
import authRoutes from "./routes/authRoutes";
import userRoutes from "./routes/userRoutes";
import playlistRoutes from "./routes/playlistRoutes";
import songRoutes from "./routes/songRoutes";
import libraryRoutes from "./routes/libraryRoutes";
import albumRoutes from "./routes/albumRoutes";
import artistRoutes from "./routes/artistRoutes";
import recommendationRoutes from "./routes/recommendationRoutes";
import notificationRoutes from "./routes/notificationRoutes";
import adminRoutes from "./routes/adminRoutes";
import reportRoutes from "./routes/reportRoutes";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  );

  // Structured request logging (method, path, status, duration, request id).
  // Skipped in test to keep CI/test output clean — the app's behavior under
  // test is asserted directly, not via log lines.
  if (env.nodeEnv !== "test") {
    app.use(
      pinoHttp({
        logger,
        autoLogging: { ignore: (req) => req.url === "/api/health" || req.url === "/api/ready" },
      })
    );
  }

  app.use(express.json({ limit: "1mb" }));
  app.use(cookieParser());

  app.use(
    rateLimit({
      windowMs: env.rateLimitWindowMs,
      limit: env.rateLimitMax,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  // Liveness/readiness probes for container orchestrators (Docker
  // healthcheck, Kubernetes, load balancers). Kept outside /api since
  // they're infra-level, not application API surface.
  app.get("/health", health);
  app.get("/ready", ready);
  app.get("/api/health", health); // kept for backwards compatibility with existing callers

  app.use("/api/auth", authRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/playlists", playlistRoutes);
  app.use("/api/songs", songRoutes);
  app.use("/api/albums", albumRoutes);
  app.use("/api/artists", artistRoutes);
  app.use("/api/library", libraryRoutes);
  app.use("/api/recommendations", recommendationRoutes);
  app.use("/api/notifications", notificationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/reports", reportRoutes);
  // Search is covered by GET /api/songs?q= and GET /api/albums?q=

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
