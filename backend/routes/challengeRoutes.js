import express from "express";
import {
  completeChallenge,
  getChallengeHistory,
  getChallenges,
  getLeaderboard,
} from "../controllers/challengeController.js";
import { protect } from "../middleware/authMiddleware.js";
import { upload } from "../middleware/uploadMiddleware.js";

const router = express.Router();

router.get("/", protect, getChallenges);
router.get("/leaderboard", protect, getLeaderboard);
router.get("/history", protect, getChallengeHistory);
router.post("/complete", protect, upload.single("proofImage"), completeChallenge);

export default router;
