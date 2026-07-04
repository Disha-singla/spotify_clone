import { prismaMock, resetPrismaMock } from "./__mocks__/prisma";
jest.mock("../src/config/prisma", () => ({ prisma: prismaMock }));

import request from "supertest";
import { createApp } from "../src/app";
import { bearer } from "./helpers/authHelpers";

const app = createApp();

afterEach(() => resetPrismaMock());

describe("Admin RBAC — GET /api/admin/users", () => {
  it("returns 401 with no Authorization header at all", async () => {
    const res = await request(app).get("/api/admin/users");
    expect(res.status).toBe(401);
  });

  it("returns 401 for a garbage/invalid token", async () => {
    const res = await request(app).get("/api/admin/users").set("Authorization", "Bearer garbage");
    expect(res.status).toBe(401);
  });

  it("returns 403 for a valid but non-admin (USER) token", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });

    const res = await request(app).get("/api/admin/users").set("Authorization", bearer("user-1", "USER"));

    expect(res.status).toBe(403);
  });

  it("returns 403 for a valid but non-admin (ARTIST) token", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });

    const res = await request(app).get("/api/admin/users").set("Authorization", bearer("artist-1", "ARTIST"));

    expect(res.status).toBe(403);
  });

  it("returns 403 (not 200) for a banned ADMIN token, since ban is enforced before role", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isBanned: true });

    const res = await request(app).get("/api/admin/users").set("Authorization", bearer("admin-1", "ADMIN"));

    expect(res.status).toBe(403);
  });

  it("returns 200 with the user list for a valid ADMIN token", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });
    prismaMock.user.findMany.mockResolvedValue([
      { id: "u1", email: "a@x.com", username: "a", displayName: "A", role: "USER", isBanned: false, emailVerified: true, createdAt: new Date() },
    ]);
    prismaMock.user.count.mockResolvedValue(1);

    const res = await request(app).get("/api/admin/users").set("Authorization", bearer("admin-1", "ADMIN"));

    expect(res.status).toBe(200);
    expect(res.body.users).toHaveLength(1);
    expect(res.body.total).toBe(1);
  });

  it("returns 401 if the token's user id no longer exists in the database (e.g. deleted account)", async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);

    const res = await request(app).get("/api/admin/users").set("Authorization", bearer("ghost", "ADMIN"));

    expect(res.status).toBe(401);
  });
});

describe("Admin RBAC — other admin routes share the same guard", () => {
  it("blocks DELETE /api/admin/users/:id for a USER token", async () => {
    prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });

    const res = await request(app)
      .delete("/api/admin/users/some-id")
      .set("Authorization", bearer("user-1", "USER"));

    expect(res.status).toBe(403);
  });

  it("blocks GET /api/admin/analytics without auth", async () => {
    const res = await request(app).get("/api/admin/analytics");
    expect(res.status).toBe(401);
  });
});
