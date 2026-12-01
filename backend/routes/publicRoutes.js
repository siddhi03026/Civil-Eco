import express from "express";
import { getPublicStats, submitContactMessage } from "../controllers/publicController.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();
const publicLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 30 });

router.get("/stats", getPublicStats);
router.post("/contact", publicLimiter, submitContactMessage);

export default router;
