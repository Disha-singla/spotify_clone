import { Router } from "express";
import { optionalAuth, requireAuth } from "../middleware/auth";
import { imageUpload } from "../middleware/upload";
import * as userController from "../controllers/userController";

const router = Router();

router.get("/me/settings", requireAuth, userController.getSettings);
router.patch("/me/settings", requireAuth, userController.updateSettings);
router.patch("/me", requireAuth, userController.updateProfile);
router.post("/me/avatar", requireAuth, imageUpload.single("avatar"), userController.uploadAvatar);

router.get("/:username", optionalAuth, userController.getUserByUsername);
router.post("/:username/follow", requireAuth, userController.followUser);
router.delete("/:username/follow", requireAuth, userController.unfollowUser);

export default router;
