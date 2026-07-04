import { prismaMock, resetPrismaMock } from "./__mocks__/prisma";
jest.mock("../src/config/prisma", () => ({ prisma: prismaMock }));

import request from "supertest";
import { createApp } from "../src/app";

const app = createApp();

afterEach(() => resetPrismaMock());

describe("GET /health", () => {
  it("returns 200 without touching the database", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body.status).toBe("ok");
    expect(typeof res.body.uptimeSeconds).toBe("number");
    expect(prismaMock.$queryRaw).not.toHaveBeenCalled();
  });
});

describe("GET /ready", () => {
  it("returns 200 when the database responds", async () => {
    prismaMock.$queryRaw.mockResolvedValue([{ "?column?": 1 }]);

    const res = await request(app).get("/ready");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: "ready", database: "up" });
  });

  it("returns 503 when the database is unreachable", async () => {
    prismaMock.$queryRaw.mockRejectedValue(new Error("connection refused"));

    const res = await request(app).get("/ready");

    expect(res.status).toBe(503);
    expect(res.body.status).toBe("not ready");
    expect(res.body.database).toBe("down");
  });
});
