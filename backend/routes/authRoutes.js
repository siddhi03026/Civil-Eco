import express from "express";
import { adminLogin, login, register, registerWorker } from "../controllers/authController.js";
import { uploadDocOrImage } from "../middleware/uploadMiddleware.js";
import { createRateLimiter } from "../middleware/rateLimitMiddleware.js";

const router = express.Router();
const authLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 40 });

router.post("/register", authLimiter, register);
router.post("/register-worker", authLimiter, uploadDocOrImage.single("govIdProof"), registerWorker);
router.post("/login", authLimiter, login);
router.post("/admin/login", authLimiter, adminLogin);

export default router;
