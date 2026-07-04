import { describe, expect, it } from "vitest";
import authReducer, { clearUser, setAuthLoading, setUser } from "../../src/store/authSlice";

describe("authSlice reducer", () => {
  it("returns the initial state", () => {
    const state = authReducer(undefined, { type: "@@INIT" });
    expect(state).toEqual({ user: null, status: "idle" });
  });

  it("setUser stores the user and marks status authenticated", () => {
    const user = { id: "u1", email: "a@b.com", role: "USER" };
    const state = authReducer(undefined, setUser(user));

    expect(state.user).toEqual(user);
    expect(state.status).toBe("authenticated");
  });

  it("clearUser resets user to null and marks status unauthenticated", () => {
    const loggedIn = { user: { id: "u1" }, status: "authenticated" };
    const state = authReducer(loggedIn, clearUser());

    expect(state.user).toBeNull();
    expect(state.status).toBe("unauthenticated");
  });

  it("setAuthLoading sets status to loading without touching the user", () => {
    const loggedIn = { user: { id: "u1" }, status: "authenticated" };
    const state = authReducer(loggedIn, setAuthLoading());

    expect(state.status).toBe("loading");
    expect(state.user).toEqual({ id: "u1" });
  });
});
