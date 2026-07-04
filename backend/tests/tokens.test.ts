import jwt from "jsonwebtoken";
import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../src/utils/tokens";

describe("tokens util", () => {
  describe("access tokens", () => {
    it("signs a token that verifies back to the same payload", () => {
      const token = signAccessToken({ sub: "user-1", role: "USER" });
      const payload = verifyAccessToken(token);

      expect(payload.sub).toBe("user-1");
      expect(payload.role).toBe("USER");
    });

    it("preserves role across all three roles", () => {
      for (const role of ["USER", "ARTIST", "ADMIN"] as const) {
        const token = signAccessToken({ sub: "u", role });
        expect(verifyAccessToken(token).role).toBe(role);
      }
    });

    it("throws on a malformed token", () => {
      expect(() => verifyAccessToken("not-a-real-token")).toThrow();
    });

    it("throws on a token signed with a different secret", () => {
      const foreignToken = jwt.sign({ sub: "user-1", role: "USER" }, "some-other-secret-1234567890");
      expect(() => verifyAccessToken(foreignToken)).toThrow();
    });

    it("throws on an expired token", () => {
      // Sign directly with jwt using the same secret env.ts loaded, but a
      // negative expiry so it's already expired the instant it's issued.
      const expired = jwt.sign({ sub: "user-1", role: "USER" }, process.env.JWT_ACCESS_SECRET as string, {
        expiresIn: -10,
      });
      expect(() => verifyAccessToken(expired)).toThrow(/expired/i);
    });

    it("throws on a refresh token used as an access token (different secret)", () => {
      const refreshToken = signRefreshToken("user-1");
      expect(() => verifyAccessToken(refreshToken)).toThrow();
    });
  });

  describe("refresh tokens", () => {
    it("signs a token that verifies back to the same user id", () => {
      const token = signRefreshToken("user-42");
      const payload = verifyRefreshToken(token);
      expect(payload.sub).toBe("user-42");
    });

    it("throws on a malformed refresh token", () => {
      expect(() => verifyRefreshToken("garbage")).toThrow();
    });

    it("throws when an access token is used as a refresh token (different secret)", () => {
      const accessToken = signAccessToken({ sub: "user-1", role: "USER" });
      expect(() => verifyRefreshToken(accessToken)).toThrow();
    });
  });
});
