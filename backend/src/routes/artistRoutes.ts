import { Router } from "express";
import * as artistController from "../controllers/artistController";

const router = Router();

router.get("/", artistController.listArtists);
router.get("/:id", artistController.getArtist);

export default router;
