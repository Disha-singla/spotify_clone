import { beforeEach, describe, expect, it } from "vitest";
import { getAccessToken, setAccessToken } from "../../src/lib/tokenHolder";

describe("tokenHolder", () => {
  beforeEach(() => {
    setAccessToken(null);
  });

  it("returns null before any token has been set", () => {
    expect(getAccessToken()).toBeNull();
  });

  it("returns the token that was set", () => {
    setAccessToken("abc.def.ghi");
    expect(getAccessToken()).toBe("abc.def.ghi");
  });

  it("overwrites a previously set token", () => {
    setAccessToken("first-token");
    setAccessToken("second-token");
    expect(getAccessToken()).toBe("second-token");
  });

  it("can be cleared back to null (e.g. on logout)", () => {
    setAccessToken("some-token");
    setAccessToken(null);
    expect(getAccessToken()).toBeNull();
  });
});
