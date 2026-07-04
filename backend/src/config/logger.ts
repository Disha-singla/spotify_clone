import pino from "pino";
import { env } from "./env";

// Pretty-printed in development for readability; plain JSON in
// production/test so log aggregators (CloudWatch, Datadog, etc.) can parse
// it without a transport dependency in the deployed image.
export const logger = pino({
  level: process.env.LOG_LEVEL || (env.nodeEnv === "production" ? "info" : "debug"),
  transport:
    env.nodeEnv === "development"
      ? { target: "pino-pretty", options: { colorize: true, translateTime: "HH:MM:ss", ignore: "pid,hostname" } }
      : undefined,
});
