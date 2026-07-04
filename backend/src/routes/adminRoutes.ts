import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth";
import * as admin from "../controllers/adminController";

const router = Router();

// Every route in this file requires an authenticated ADMIN — enforced once
// here rather than repeated per-route, so a future route can't accidentally
// be added without the check.
router.use(requireAuth, requireRole("ADMIN"));

router.get("/analytics", admin.getAnalytics);

router.get("/users", admin.listUsers);
router.patch("/users/:id", admin.updateUser);
router.delete("/users/:id", admin.deleteUser);

router.post("/songs", admin.createSong);
router.patch("/songs/:id", admin.updateSong);
router.delete("/songs/:id", admin.deleteSong);

router.post("/artists", admin.createArtist);
router.patch("/artists/:id", admin.updateArtist);
router.delete("/artists/:id", admin.deleteArtist);

router.post("/albums", admin.createAlbum);
router.patch("/albums/:id", admin.updateAlbum);
router.delete("/albums/:id", admin.deleteAlbum);

router.get("/playlists", admin.listAllPlaylists);
router.delete("/playlists/:id", admin.deletePlaylistAsAdmin);

router.get("/reports", admin.listReports);
router.patch("/reports/:id/resolve", admin.resolveReport);

export default router;
