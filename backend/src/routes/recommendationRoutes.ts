import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import * as recommendationController from "../controllers/recommendationController";

const router = Router();

router.get("/songs/:id/similar", recommendationController.similarSongs);
router.get("/artists/:id/similar", recommendationController.similarArtists);
router.get("/for-you", requireAuth, recommendationController.forYou);

export default router;
