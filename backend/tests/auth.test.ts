import { prismaMock, resetPrismaMock } from "./__mocks__/prisma";
jest.mock("../src/config/prisma", () => ({ prisma: prismaMock }));

import { Response } from "express";
import { AuthedRequest, optionalAuth, requireAuth, requireRole } from "../src/middleware/auth";
import { AppError } from "../src/middleware/error";
import { signAccessToken } from "../src/utils/tokens";

afterEach(() => resetPrismaMock());

function reqWithAuth(header?: string): AuthedRequest {
  return { headers: { authorization: header } } as AuthedRequest;
}

function flushMicrotasks() {
  return new Promise((resolve) => setImmediate(resolve));
}

describe("requireAuth", () => {
  it("calls next with 401 when no Authorization header is present", () => {
    const next = jest.fn();
    requireAuth(reqWithAuth(undefined), {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err).toBeInstanceOf(AppError);
    expect(err.statusCode).toBe(401);
  });

  it("calls next with 401 when the header doesn't start with 'Bearer '", () => {
    const next = jest.fn();
    requireAuth(reqWithAuth("Token abc123"), {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect((next.mock.calls[0][0] as AppError).statusCode).toBe(401);
  });

  it("calls next with 401 for a malformed/invalid JWT", () => {
    const next = jest.fn();
    requireAuth(reqWithAuth("Bearer not-a-real-token"), {} as Response, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
    expect(err.message).toMatch(/invalid or expired/i);
  });

  it("attaches req.user and calls next() with no args for a valid token of an active user", async () => {
    const token = signAccessToken({ sub: "user-1", role: "USER" });
    const req = reqWithAuth(`Bearer ${token}`);
    const next = jest.fn();

    prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });

    requireAuth(req, {} as Response, next);
    await flushMicrotasks();

    expect(req.user).toEqual({ id: "user-1", role: "USER" });
    expect(next).toHaveBeenCalledWith(); // called with no error
  });

  it("calls next with 401 when the user no longer exists", async () => {
    const token = signAccessToken({ sub: "deleted-user", role: "USER" });
    const req = reqWithAuth(`Bearer ${token}`);
    const next = jest.fn();

    prismaMock.user.findUnique.mockResolvedValue(null);

    requireAuth(req, {} as Response, next);
    await flushMicrotasks();

    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(401);
  });

  it("calls next with 403 (not 401) when the user is banned", async () => {
    const token = signAccessToken({ sub: "banned-user", role: "USER" });
    const req = reqWithAuth(`Bearer ${token}`);
    const next = jest.fn();

    prismaMock.user.findUnique.mockResolvedValue({ isBanned: true });

    requireAuth(req, {} as Response, next);
    await flushMicrotasks();

    const err = next.mock.calls[0][0] as AppError;
    expect(err.statusCode).toBe(403);
    expect(req.user).toBeUndefined();
  });

  // Regression test for the fixed bug: a database failure during the
  // post-JWT-verification lookup must propagate as a genuine error (so the
  // errorHandler eventually returns 500), and must NOT be mislabeled as
  // "Invalid token" the way it was before the fix.
  it("propagates a database failure as a real error, not a fake 'invalid token'", async () => {
    const token = signAccessToken({ sub: "user-1", role: "USER" });
    const req = reqWithAuth(`Bearer ${token}`);
    const next = jest.fn();

    const dbError = new Error("connection to database timed out");
    prismaMock.user.findUnique.mockRejectedValue(dbError);

    requireAuth(req, {} as Response, next);
    await flushMicrotasks();

    expect(next).toHaveBeenCalledWith(dbError);
    const passedErr = next.mock.calls[0][0];
    expect(passedErr).not.toBeInstanceOf(AppError);
    expect(passedErr.message).not.toMatch(/invalid.*token/i);
  });
});

describe("requireRole", () => {
  it("calls next with 401 if req.user is missing (requireAuth didn't run)", () => {
    const next = jest.fn();
    requireRole("ADMIN")({ } as AuthedRequest, {} as Response, next);

    expect((next.mock.calls[0][0] as AppError).statusCode).toBe(401);
  });

  it("calls next with 403 when the user's role isn't in the allowed list", () => {
    const next = jest.fn();
    const req = { user: { id: "u1", role: "USER" } } as AuthedRequest;

    requireRole("ADMIN")(req, {} as Response, next);

    expect((next.mock.calls[0][0] as AppError).statusCode).toBe(403);
  });

  it("calls next() with no error when the user's role is allowed", () => {
    const next = jest.fn();
    const req = { user: { id: "u1", role: "ADMIN" } } as AuthedRequest;

    requireRole("ADMIN")(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });

  it("supports multiple allowed roles", () => {
    const next = jest.fn();
    const req = { user: { id: "u1", role: "ARTIST" } } as AuthedRequest;

    requireRole("ARTIST", "ADMIN")(req, {} as Response, next);

    expect(next).toHaveBeenCalledWith();
  });
});

describe("optionalAuth", () => {
  it("calls next() without setting req.user when no header is present", () => {
    const req = reqWithAuth(undefined);
    const next = jest.fn();

    optionalAuth(req, {} as Response, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalledWith();
  });

  it("sets req.user for a valid token without touching the database", () => {
    const token = signAccessToken({ sub: "user-9", role: "ARTIST" });
    const req = reqWithAuth(`Bearer ${token}`);
    const next = jest.fn();

    optionalAuth(req, {} as Response, next);

    expect(req.user).toEqual({ id: "user-9", role: "ARTIST" });
    expect(next).toHaveBeenCalledWith();
    expect(prismaMock.user.findUnique).not.toHaveBeenCalled();
  });

  it("silently treats an invalid token as anonymous rather than erroring", () => {
    const req = reqWithAuth("Bearer garbage-token");
    const next = jest.fn();

    optionalAuth(req, {} as Response, next);

    expect(req.user).toBeUndefined();
    expect(next).toHaveBeenCalledWith();
  });
});
