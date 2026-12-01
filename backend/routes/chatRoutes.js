import express from "express";
import { chatWithGroq, deleteChatSession, getChatHistory } from "../controllers/chatController.js";
import { protect } from "../middleware/authMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();
const aiLimiter = createRateLimiter({ windowMs: 60 * 1000, max: 25 });

router.post("/", protect, aiLimiter, chatWithGroq);
router.get("/history", protect, getChatHistory);
router.delete("/history/:id", protect, deleteChatSession);

export default router;
