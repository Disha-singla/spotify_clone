import axios from "axios";
import MockAdapter from "axios-mock-adapter";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient, onAuthEvent } from "../../src/lib/apiClient";
import { getAccessToken, setAccessToken } from "../../src/lib/tokenHolder";

// One mock adapter for the apiClient instance, one for the raw axios module
// (refreshAccessToken() in apiClient.js calls axios.post directly, not
// through the apiClient instance, to avoid recursing through interceptors).
const apiMock = new MockAdapter(apiClient);
const rawAxiosMock = new MockAdapter(axios);

beforeEach(() => {
  setAccessToken(null);
});

afterEach(() => {
  apiMock.reset();
  rawAxiosMock.reset();
});

describe("apiClient request interceptor", () => {
  it("does not set an Authorization header when there is no access token", async () => {
    apiMock.onGet("/songs").reply((config) => {
      expect(config.headers.Authorization).toBeUndefined();
      return [200, { songs: [] }];
    });

    await apiClient.get("/songs");
  });

  it("attaches 'Bearer <token>' when an access token is set", async () => {
    setAccessToken("my-access-token");

    apiMock.onGet("/auth/me").reply((config) => {
      expect(config.headers.Authorization).toBe("Bearer my-access-token");
      return [200, { user: { id: "u1" } }];
    });

    await apiClient.get("/auth/me");
  });
});

describe("apiClient response interceptor — 401 refresh flow", () => {
  it("transparently refreshes the token and retries the original request on a 401", async () => {
    setAccessToken("expired-token");

    let callCount = 0;
    apiMock.onGet("/library/liked-songs").reply((config) => {
      callCount += 1;
      if (callCount === 1) {
        expect(config.headers.Authorization).toBe("Bearer expired-token");
        return [401, { error: "Invalid or expired access token" }];
      }
      // Retry should carry the newly refreshed token.
      expect(config.headers.Authorization).toBe("Bearer fresh-token");
      return [200, { songs: [] }];
    });

    rawAxiosMock.onPost(/\/auth\/refresh$/).reply(200, { accessToken: "fresh-token" });

    const res = await apiClient.get("/library/liked-songs");

    expect(res.status).toBe(200);
    expect(callCount).toBe(2);
    expect(getAccessToken()).toBe("fresh-token");
  });

  it("does not attempt a refresh loop — retries at most once per request", async () => {
    setAccessToken("expired-token");

    let callCount = 0;
    apiMock.onGet("/library/liked-songs").reply(() => {
      callCount += 1;
      return [401, { error: "still invalid" }];
    });
    rawAxiosMock.onPost(/\/auth\/refresh$/).reply(200, { accessToken: "fresh-token" });

    await expect(apiClient.get("/library/liked-songs")).rejects.toBeTruthy();
    // Original attempt + exactly one retry, never an infinite loop.
    expect(callCount).toBe(2);
  });

  it("clears the access token and emits a 'logout' auth event when refresh itself fails", async () => {
    setAccessToken("expired-token");
    const onLogout = vi.fn();
    const unsubscribe = onAuthEvent((event) => {
      if (event === "logout") onLogout();
    });

    apiMock.onGet("/library/liked-songs").reply(401, { error: "expired" });
    rawAxiosMock.onPost(/\/auth\/refresh$/).reply(401, { error: "Session expired" });

    await expect(apiClient.get("/library/liked-songs")).rejects.toBeTruthy();

    expect(getAccessToken()).toBeNull();
    expect(onLogout).toHaveBeenCalledTimes(1);
    unsubscribe();
  });

  it("does not attempt a refresh for 401s coming from /auth/ endpoints themselves", async () => {
    apiMock.onPost("/auth/login").reply(401, { error: "Invalid credentials" });

    await expect(apiClient.post("/auth/login", {})).rejects.toBeTruthy();
    // No refresh call should have been made.
    expect(rawAxiosMock.history.post.length).toBe(0);
  });

  it("passes through non-401 errors without touching the token", async () => {
    setAccessToken("some-token");
    apiMock.onGet("/songs").reply(500, { error: "Internal Server Error" });

    await expect(apiClient.get("/songs")).rejects.toBeTruthy();
    expect(getAccessToken()).toBe("some-token");
  });
});
