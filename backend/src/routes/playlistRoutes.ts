import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { imageUpload } from "../middleware/upload";
import * as playlistController from "../controllers/playlistController";

const router = Router();

router.post("/", requireAuth, playlistController.createPlaylist);
router.get("/user/:username", optionalAuth, playlistController.listUserPlaylists);
router.get("/:id", optionalAuth, playlistController.getPlaylist);
router.patch("/:id", requireAuth, playlistController.updatePlaylist);
router.delete("/:id", requireAuth, playlistController.deletePlaylist);
router.post("/:id/cover", requireAuth, imageUpload.single("cover"), playlistController.uploadPlaylistCover);

router.post("/:id/songs", requireAuth, playlistController.addSongToPlaylist);
router.delete("/:id/songs/:songId", requireAuth, playlistController.removeSongFromPlaylist);
router.put("/:id/songs/order", requireAuth, playlistController.reorderPlaylist);

export default router;
