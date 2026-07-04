import bcrypt from "bcryptjs";
import crypto from "crypto";
import { Response } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { AppError, asyncHandler } from "../middleware/error";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/tokens";
import { generateRawToken, hashToken } from "../utils/tokenHash";
import { getEmailProvider } from "../services/emailProvider";
import { passwordChangedEmail, passwordResetEmail, verificationEmail } from "../services/emailTemplates";
import { AuthedRequest } from "../middleware/auth";

const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000;

async function issueVerificationEmail(userId: string, email: string) {
  const raw = generateRawToken();
  await prisma.verificationToken.create({
    data: {
      userId,
      tokenHash: hashToken(raw),
      purpose: "EMAIL_VERIFICATION",
      expiresAt: new Date(Date.now() + EMAIL_VERIFICATION_TTL_MS),
    },
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${raw}`;
  const { subject, html } = verificationEmail(verifyUrl);
  await getEmailProvider().send({ to: email, subject, html });
}

const REFRESH_COOKIE = "refresh_token";
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res: Response, token: string) {
  res.cookie(REFRESH_COOKIE, token, {
    httpOnly: true,
    secure: env.nodeEnv === "production",
    sameSite: "lax",
    maxAge: REFRESH_TTL_MS,
    path: "/api/auth",
  });
}

const signupSchema = z.object({
  email: z.string().email(),
  username: z
    .string()
    .min(3)
    .max(24)
    .regex(/^[a-zA-Z0-9_]+$/, "Username may only contain letters, numbers, underscores"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  displayName: z.string().min(1).max(60),
});

export const signup = asyncHandler(async (req, res) => {
  const data = signupSchema.parse(req.body);

  const existing = await prisma.user.findFirst({
    where: { OR: [{ email: data.email }, { username: data.username }] },
  });
  if (existing) {
    throw new AppError("Email or username already in use", 409);
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  const user = await prisma.user.create({
    data: {
      email: data.email,
      username: data.username,
      displayName: data.displayName,
      passwordHash,
    },
  });

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken(user.id);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: crypto.createHash("sha256").update(refreshToken).digest("hex"),
      userAgent: req.headers["user-agent"] ?? undefined,
      ip: req.ip,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  setRefreshCookie(res, refreshToken);

  // Don't fail signup if the email provider has a transient issue — the user
  // can still request a fresh verification link via /auth/resend-verification.
  await issueVerificationEmail(user.id, user.email).catch((err) => {
    // eslint-disable-next-line no-console
    console.error("Failed to send verification email:", err);
  });

  res.status(201).json({
    accessToken,
    user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role },
  });
});

const loginSchema = z.object({
  emailOrUsername: z.string().min(1),
  password: z.string().min(1),
});

export const login = asyncHandler(async (req, res) => {
  const data = loginSchema.parse(req.body);

  const user = await prisma.user.findFirst({
    where: { OR: [{ email: data.emailOrUsername }, { username: data.emailOrUsername }] },
  });
  if (!user) throw new AppError("Invalid credentials", 401);

  const valid = await bcrypt.compare(data.password, user.passwordHash);
  if (!valid) throw new AppError("Invalid credentials", 401);

  if (user.isBanned) throw new AppError("This account has been suspended", 403);

  const accessToken = signAccessToken({ sub: user.id, role: user.role });
  const refreshToken = signRefreshToken(user.id);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: crypto.createHash("sha256").update(refreshToken).digest("hex"),
      userAgent: req.headers["user-agent"] ?? undefined,
      ip: req.ip,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  setRefreshCookie(res, refreshToken);
  res.json({
    accessToken,
    user: { id: user.id, email: user.email, username: user.username, displayName: user.displayName, role: user.role },
  });
});

export const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new AppError("No refresh token provided", 401);

  let payload: { sub: string };
  try {
    payload = verifyRefreshToken(token);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const hashed = crypto.createHash("sha256").update(token).digest("hex");
  const session = await prisma.session.findUnique({ where: { refreshToken: hashed } });

  if (!session || session.revoked || session.expiresAt < new Date()) {
    throw new AppError("Session expired, please log in again", 401);
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user) throw new AppError("User not found", 401);

  // Rotate refresh token
  await prisma.session.update({ where: { id: session.id }, data: { revoked: true } });

  const newAccessToken = signAccessToken({ sub: user.id, role: user.role });
  const newRefreshToken = signRefreshToken(user.id);

  await prisma.session.create({
    data: {
      userId: user.id,
      refreshToken: crypto.createHash("sha256").update(newRefreshToken).digest("hex"),
      userAgent: req.headers["user-agent"] ?? undefined,
      ip: req.ip,
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    },
  });

  setRefreshCookie(res, newRefreshToken);
  res.json({ accessToken: newAccessToken });
});

export const logout = asyncHandler(async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    const hashed = crypto.createHash("sha256").update(token).digest("hex");
    await prisma.session.updateMany({ where: { refreshToken: hashed }, data: { revoked: true } });
  }
  res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
  res.status(204).send();
});

export const me = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { id: true, email: true, username: true, displayName: true, avatarUrl: true, role: true, createdAt: true },
  });
  if (!user) throw new AppError("User not found", 404);
  res.json({ user });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

export const changePassword = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  const data = changePasswordSchema.parse(req.body);

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) throw new AppError("User not found", 404);

  const valid = await bcrypt.compare(data.currentPassword, user.passwordHash);
  if (!valid) throw new AppError("Current password is incorrect", 401);

  const passwordHash = await bcrypt.hash(data.newPassword, 12);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });

  // Revoke all sessions to force re-login everywhere
  await prisma.session.updateMany({ where: { userId: user.id }, data: { revoked: true } });

  const { subject, html } = passwordChangedEmail();
  await getEmailProvider()
    .send({ to: user.email, subject, html })
    .catch((err) => console.error("Failed to send password-changed email:", err));

  res.status(204).send();
});

export const deleteAccount = asyncHandler(async (req: AuthedRequest, res) => {
  if (!req.user) throw new AppError("Unauthenticated", 401);
  await prisma.user.delete({ where: { id: req.user.id } });
  res.clearCookie(REFRESH_COOKIE, { path: "/api/auth" });
  res.status(204).send();
});

// ── Email verification ──────────────────────────────────────────────

const verifyEmailSchema = z.object({ token: z.string().min(1) });

export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = verifyEmailSchema.parse(req.body);
  const tokenHash = hashToken(token);

  const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });
  if (!record || record.purpose !== "EMAIL_VERIFICATION") {
    throw new AppError("Invalid or expired verification link", 400);
  }
  if (record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("This verification link has expired. Request a new one.", 400);
  }

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerified: true } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ]);

  res.status(204).send();
});

const resendVerificationSchema = z.object({ email: z.string().email() });

export const resendVerification = asyncHandler(async (req, res) => {
  const { email } = resendVerificationSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });

  // Always respond 204 regardless of whether the account exists or is already
  // verified — prevents leaking which emails are registered.
  if (user && !user.emailVerified) {
    // Invalidate any outstanding verification tokens for this user first.
    await prisma.verificationToken.updateMany({
      where: { userId: user.id, purpose: "EMAIL_VERIFICATION", usedAt: null },
      data: { usedAt: new Date() },
    });
    await issueVerificationEmail(user.id, user.email).catch((err) =>
      console.error("Failed to resend verification email:", err)
    );
  }

  res.status(204).send();
});

// ── Forgot / reset password ─────────────────────────────────────────

const forgotPasswordSchema = z.object({ email: z.string().email() });

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = forgotPasswordSchema.parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });

  // Same anti-enumeration pattern as resendVerification: always 204.
  if (user) {
    await prisma.verificationToken.updateMany({
      where: { userId: user.id, purpose: "PASSWORD_RESET", usedAt: null },
      data: { usedAt: new Date() },
    });

    const raw = generateRawToken();
    await prisma.verificationToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(raw),
        purpose: "PASSWORD_RESET",
        expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS),
      },
    });

    const resetUrl = `${env.clientUrl}/reset-password?token=${raw}`;
    const { subject, html } = passwordResetEmail(resetUrl);
    await getEmailProvider()
      .send({ to: user.email, subject, html })
      .catch((err) => console.error("Failed to send reset email:", err));
  }

  res.status(204).send();
});

const resetPasswordSchema = z.object({
  token: z.string().min(1),
  newPassword: z.string().min(8),
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = resetPasswordSchema.parse(req.body);
  const tokenHash = hashToken(token);

  const record = await prisma.verificationToken.findUnique({ where: { tokenHash } });
  if (!record || record.purpose !== "PASSWORD_RESET") {
    throw new AppError("Invalid or expired reset link", 400);
  }
  if (record.usedAt || record.expiresAt < new Date()) {
    throw new AppError("This reset link has expired. Request a new one.", 400);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
    prisma.verificationToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
    prisma.session.updateMany({ where: { userId: record.userId }, data: { revoked: true } }),
  ]);

  const user = await prisma.user.findUnique({ where: { id: record.userId } });
  if (user) {
    const { subject, html } = passwordChangedEmail();
    await getEmailProvider()
      .send({ to: user.email, subject, html })
      .catch((err) => console.error("Failed to send password-changed email:", err));
  }

  res.status(204).send();
});
