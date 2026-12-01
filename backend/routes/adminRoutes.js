import express from "express";
import {
  createChallengeAdmin,
  deleteChallengeAdmin,
  deleteUser,
  getAdminAnalytics,
  getAllIssuesAdmin,
  getAllUsers,
  getWorkersAdmin,
  reviewWorkerAdmin,
  toggleUserStatus,
  updateChallengeAdmin,
} from "../controllers/adminController.js";
import {
  createAnnouncement,
  deleteAnnouncement,
  getAllAnnouncementsAdmin,
  updateAnnouncement,
} from "../controllers/announcementController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect, requireRole("admin"));

router.get("/users", getAllUsers);
router.put("/users/:id/status", toggleUserStatus);
router.delete("/users/:id", deleteUser);

router.get("/workers", getWorkersAdmin);
router.put("/workers/:id/review", reviewWorkerAdmin);

router.get("/issues", getAllIssuesAdmin);
router.get("/analytics", getAdminAnalytics);

router.post("/challenges", createChallengeAdmin);
router.put("/challenges/:id", updateChallengeAdmin);
router.delete("/challenges/:id", deleteChallengeAdmin);

router.get("/announcements", getAllAnnouncementsAdmin);
router.post("/announcements", createAnnouncement);
router.put("/announcements/:id", updateAnnouncement);
router.delete("/announcements/:id", deleteAnnouncement);

export default router;
