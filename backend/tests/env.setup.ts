// Runs before the test framework is installed and before each test file's
// modules are required. env.ts validates process.env at import time via
// zod, so these must be set before anything imports config/env (directly
// or transitively through utils/tokens, config/prisma, controllers, etc).
process.env.NODE_ENV = "test";
process.env.PORT = "4000";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.DATABASE_URL = "postgresql://test:test@localhost:5432/test_db?schema=public";
process.env.JWT_ACCESS_SECRET = "test_access_secret_at_least_16_chars";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret_at_least_16_chars";
process.env.JWT_ACCESS_EXPIRES_IN = "15m";
process.env.JWT_REFRESH_EXPIRES_IN = "7d";
process.env.RATE_LIMIT_WINDOW_MS = "900000";
process.env.RATE_LIMIT_MAX = "1000";
process.env.EMAIL_FROM = "Spotify Clone <onboarding@resend.dev>";
// RESEND_API_KEY intentionally left unset — emailProvider falls back to a
// console-logging provider in that case (see services/emailProvider.ts).
