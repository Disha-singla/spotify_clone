import { Router } from "express";
import * as songController from "../controllers/songController";

const router = Router();

router.get("/", songController.listSongs);
router.get("/:id", songController.getSong);

export default router;
