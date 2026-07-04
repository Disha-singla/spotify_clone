import { prismaMock, resetPrismaMock } from "./__mocks__/prisma";
jest.mock("../src/config/prisma", () => ({ prisma: prismaMock }));

import request from "supertest";
import { createApp } from "../src/app";
import { bearer } from "./helpers/authHelpers";

const app = createApp();

const OWNER_ID = "owner-1";
const OTHER_USER_ID = "other-2";

function ownedPlaylist(overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: "playlist-1",
    title: "My Playlist",
    description: null,
    coverUrl: null,
    isPublic: true,
    ownerId: OWNER_ID,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

beforeEach(() => {
  // Every route under test goes through requireAuth first, which looks up
  // the caller to check ban status — default to "active, not banned".
  prismaMock.user.findUnique.mockResolvedValue({ isBanned: false });
});

afterEach(() => resetPrismaMock());

describe("PATCH /api/playlists/:id (update)", () => {
  it("returns 401 with no auth", async () => {
    const res = await request(app).patch("/api/playlists/playlist-1").send({ title: "x" });
    expect(res.status).toBe(401);
  });

  it("returns 404 when the playlist doesn't exist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .patch("/api/playlists/does-not-exist")
      .set("Authorization", bearer(OWNER_ID))
      .send({ title: "New title" });

    expect(res.status).toBe(404);
  });

  it("returns 403 when the authenticated user does not own the playlist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());

    const res = await request(app)
      .patch("/api/playlists/playlist-1")
      .set("Authorization", bearer(OTHER_USER_ID))
      .send({ title: "Hijacked title" });

    expect(res.status).toBe(403);
    expect(prismaMock.playlist.update).not.toHaveBeenCalled();
  });

  it("allows the owner to update their own playlist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());
    prismaMock.playlist.update.mockResolvedValue(ownedPlaylist({ title: "New title" }));

    const res = await request(app)
      .patch("/api/playlists/playlist-1")
      .set("Authorization", bearer(OWNER_ID))
      .send({ title: "New title" });

    expect(res.status).toBe(200);
    expect(res.body.playlist.title).toBe("New title");
  });
});

describe("DELETE /api/playlists/:id (delete)", () => {
  it("returns 403 when a non-owner tries to delete", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());

    const res = await request(app)
      .delete("/api/playlists/playlist-1")
      .set("Authorization", bearer(OTHER_USER_ID));

    expect(res.status).toBe(403);
    expect(prismaMock.playlist.delete).not.toHaveBeenCalled();
  });

  it("allows the owner to delete their own playlist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());
    prismaMock.playlist.delete.mockResolvedValue(ownedPlaylist());

    const res = await request(app)
      .delete("/api/playlists/playlist-1")
      .set("Authorization", bearer(OWNER_ID));

    expect(res.status).toBe(204);
  });

  it("returns 404 deleting a playlist that doesn't exist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(null);

    const res = await request(app)
      .delete("/api/playlists/nope")
      .set("Authorization", bearer(OWNER_ID));

    expect(res.status).toBe(404);
  });
});

describe("POST /api/playlists/:id/songs (add song) — ownership gate", () => {
  it("returns 403 when a non-owner tries to add a song", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());

    const res = await request(app)
      .post("/api/playlists/playlist-1/songs")
      .set("Authorization", bearer(OTHER_USER_ID))
      .send({ songId: "550e8400-e29b-41d4-a716-446655440000" });

    expect(res.status).toBe(403);
    expect(prismaMock.playlistSong.create).not.toHaveBeenCalled();
  });
});

describe("PUT /api/playlists/:id/songs/order (reorder) — ownership gate", () => {
  it("returns 403 when a non-owner tries to reorder songs", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue(ownedPlaylist());

    const res = await request(app)
      .put("/api/playlists/playlist-1/songs/order")
      .set("Authorization", bearer(OTHER_USER_ID))
      .send({ songIds: ["550e8400-e29b-41d4-a716-446655440000"] });

    expect(res.status).toBe(403);
  });
});

describe("GET /api/playlists/:id (read) — private playlist visibility", () => {
  it("returns 403 when a private playlist is requested by a non-owner", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue({
      ...ownedPlaylist({ isPublic: false }),
      owner: { id: OWNER_ID, username: "owner", displayName: "Owner", avatarUrl: null },
      songs: [],
    });

    const res = await request(app)
      .get("/api/playlists/playlist-1")
      .set("Authorization", bearer(OTHER_USER_ID));

    expect(res.status).toBe(403);
  });

  it("allows the owner to view their own private playlist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue({
      ...ownedPlaylist({ isPublic: false }),
      owner: { id: OWNER_ID, username: "owner", displayName: "Owner", avatarUrl: null },
      songs: [],
    });

    const res = await request(app)
      .get("/api/playlists/playlist-1")
      .set("Authorization", bearer(OWNER_ID));

    expect(res.status).toBe(200);
    expect(res.body.playlist.isOwner).toBe(true);
  });

  it("allows anonymous (no auth) access to a public playlist", async () => {
    prismaMock.playlist.findUnique.mockResolvedValue({
      ...ownedPlaylist({ isPublic: true }),
      owner: { id: OWNER_ID, username: "owner", displayName: "Owner", avatarUrl: null },
      songs: [],
    });

    const res = await request(app).get("/api/playlists/playlist-1");

    expect(res.status).toBe(200);
    expect(res.body.playlist.isOwner).toBe(false);
  });
});
