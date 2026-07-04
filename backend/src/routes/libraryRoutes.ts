import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import * as libraryController from "../controllers/libraryController";

const router = Router();

router.get("/songs", requireAuth, libraryController.listLikedSongs);
router.put("/songs/:songId", requireAuth, libraryController.likeSong);
router.delete("/songs/:songId", requireAuth, libraryController.unlikeSong);

router.get("/albums", requireAuth, libraryController.listSavedAlbums);
router.put("/albums/:albumId", requireAuth, libraryController.saveAlbum);
router.delete("/albums/:albumId", requireAuth, libraryController.unsaveAlbum);

router.get("/artists", requireAuth, libraryController.listFollowedArtists);
router.put("/artists/:artistId", requireAuth, libraryController.followArtist);
router.delete("/artists/:artistId", requireAuth, libraryController.unfollowArtist);

router.get("/history", requireAuth, libraryController.listHistory);
router.post("/history", requireAuth, libraryController.recordHistory);

export default router;
