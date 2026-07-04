import { Router } from "express";
import * as albumController from "../controllers/albumController";

const router = Router();

router.get("/", albumController.listAlbums);
router.get("/:id", albumController.getAlbum);

export default router;
