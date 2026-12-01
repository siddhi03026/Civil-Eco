import express from "express";
import {
  acceptWorkerTask,
  getWorkerDashboard,
  getWorkerTasks,
  updateWorkerTask,
} from "../controllers/workerController.js";
import { protect, requireRole } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.use(protect, requireRole("worker"));

router.get("/dashboard", getWorkerDashboard);
router.get("/tasks", getWorkerTasks);
router.put("/tasks/:id/accept", acceptWorkerTask);
router.put(
  "/tasks/:id/status",
  upload.fields([
    { name: "beforeImages", maxCount: 3 },
    { name: "afterImages", maxCount: 3 },
  ]),
  updateWorkerTask
);

export default router;
