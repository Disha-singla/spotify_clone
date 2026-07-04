import { z } from "zod";
import { Request, Response } from "express";
import { AppError, asyncHandler, errorHandler, notFoundHandler } from "../src/middleware/error";

function mockRes(): Response {
  const res: Partial<Response> = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res as Response;
}

describe("error middleware", () => {
  // Silence the console.error the handler intentionally logs for unhandled errors.
  let consoleErrorSpy: jest.SpyInstance;
  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  describe("errorHandler", () => {
    it("responds with the AppError's statusCode and message", () => {
      const res = mockRes();
      const err = new AppError("You don't own this playlist", 403);

      errorHandler(err, {} as Request, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(403);
      expect(res.json).toHaveBeenCalledWith({
        error: "You don't own this playlist",
        details: undefined,
      });
    });

    it("includes AppError details when provided", () => {
      const res = mockRes();
      const err = new AppError("Bad request", 400, { field: "email" });

      errorHandler(err, {} as Request, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({ error: "Bad request", details: { field: "email" } });
    });

    it("defaults to 400 when AppError is constructed without a statusCode", () => {
      const res = mockRes();
      errorHandler(new AppError("Oops"), {} as Request, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(400);
    });

    it("formats ZodError as a 400 validation failure with field errors", () => {
      const res = mockRes();
      const schema = z.object({ email: z.string().email() });
      const result = schema.safeParse({ email: "not-an-email" });
      expect(result.success).toBe(false);

      errorHandler(!result.success ? result.error : undefined, {} as Request, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(400);
      const jsonArg = (res.json as jest.Mock).mock.calls[0][0];
      expect(jsonArg.error).toBe("Validation failed");
      expect(jsonArg.details).toHaveProperty("email");
    });

    it("responds 500 for a plain unexpected Error without leaking internals as the message", () => {
      const res = mockRes();
      errorHandler(new Error("some internal db connection string leaked"), {} as Request, res, jest.fn());

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
    });

    it("responds 500 for a non-Error thrown value (e.g. a rejected string)", () => {
      const res = mockRes();
      errorHandler("just a string", {} as Request, res, jest.fn());
      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({ error: "Internal Server Error" });
    });
  });

  describe("notFoundHandler", () => {
    it("responds 404 with the requested path", () => {
      const res = mockRes();
      notFoundHandler({ originalUrl: "/api/does-not-exist" } as Request, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ error: "Not Found", path: "/api/does-not-exist" });
    });
  });

  describe("asyncHandler", () => {
    it("forwards a rejected promise to next() instead of throwing unhandled", async () => {
      const next = jest.fn();
      const boom = new Error("async failure");
      const handler = asyncHandler(async () => {
        throw boom;
      });

      await handler({} as Request, mockRes(), next);

      expect(next).toHaveBeenCalledWith(boom);
    });

    it("does not call next() when the wrapped handler resolves normally", async () => {
      const next = jest.fn();
      const handler = asyncHandler(async (_req, res) => {
        res.status(200).json({ ok: true });
      });

      await handler({} as Request, mockRes(), next);

      expect(next).not.toHaveBeenCalled();
    });
  });
});
