import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import * as notificationController from "../controllers/notificationController";

const router = Router();

router.get("/", requireAuth, notificationController.listNotifications);
router.patch("/:id/read", requireAuth, notificationController.markNotificationRead);
router.patch("/read-all", requireAuth, notificationController.markAllNotificationsRead);

export default router;
