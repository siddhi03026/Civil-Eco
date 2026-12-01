import Challenge from "../models/Challenge.js";
import ChallengeSubmission from "../models/ChallengeSubmission.js";
import User from "../models/User.js";
import UserProgress from "../models/UserProgress.js";
import Issue from "../models/Issue.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createNotification } from "../services/notificationService.js";
import { computeCitizenBadges, sanitizeText } from "../utils/helpers.js";

const dayDiff = (a, b) => {
  const oneDay = 24 * 60 * 60 * 1000;
  const d1 = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  const d2 = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  return Math.floor((d1 - d2) / oneDay);
};

export const getChallenges = asyncHandler(async (req, res) => {
  const [challenges, submissions] = await Promise.all([
    Challenge.find({ isActive: true }).sort({ createdAt: 1 }),
    ChallengeSubmission.find({ userId: req.user._id }),
  ]);

  const submissionMap = new Map(
    submissions.map((s) => [s.challengeId.toString(), s])
  );

  const enriched = challenges.map((c) => {
    const sub = submissionMap.get(c._id.toString());
    return {
      ...c.toObject(),
      completed: Boolean(sub),
      submission: sub || null,
    };
  });

  res.json({ success: true, count: enriched.length, challenges: enriched });
});

export const completeChallenge = asyncHandler(async (req, res) => {
  const challengeId = req.body.challengeId;
  const proofText = sanitizeText(req.body.proofText || "", 500);
  const proofImage = req.file ? `/uploads/${req.file.filename}` : "";

  if (!challengeId) {
    res.status(400);
    throw new Error("challengeId is required");
  }

  const challenge = await Challenge.findById(challengeId);
  if (!challenge || !challenge.isActive) {
    res.status(404);
    throw new Error("Challenge not found");
  }

  let progress = await UserProgress.findOne({ userId: req.user._id });
  if (!progress) {
    progress = await UserProgress.create({
      userId: req.user._id,
      completedChallenges: [],
      totalPoints: 0,
      streak: 0,
    });
  }

  const existingSub = await ChallengeSubmission.findOne({
    userId: req.user._id,
    challengeId: challenge._id,
  });

  const alreadyInProgress = progress.completedChallenges.some(
    (id) => id.toString() === challenge._id.toString()
  );

  if (existingSub || alreadyInProgress) {
    return res.json({
      success: true,
      alreadyCompleted: true,
      message: "Challenge already completed — duplicate points are prevented",
      progress,
    });
  }

  if (challenge.requiresProof && !proofText && !proofImage) {
    res.status(400);
    throw new Error("This challenge requires completion proof (note or photo)");
  }

  await ChallengeSubmission.create({
    userId: req.user._id,
    challengeId: challenge._id,
    proofText,
    proofImage,
    status: "approved",
    pointsAwarded: challenge.points,
  });

  const now = new Date();
  if (!progress.lastCompletedAt) {
    progress.streak = 1;
  } else {
    const diff = dayDiff(now, progress.lastCompletedAt);
    if (diff === 1) progress.streak += 1;
    else if (diff > 1) progress.streak = 1;
  }

  progress.completedChallenges.push(challenge._id);
  progress.totalPoints += challenge.points;
  progress.lastCompletedAt = now;
  await progress.save();

  const resolvedCount = await Issue.countDocuments({ userId: req.user._id, status: "resolved" });
  const badges = computeCitizenBadges(
    progress.totalPoints,
    progress.completedChallenges.length,
    resolvedCount
  );
  await User.updateOne({ _id: req.user._id }, { $set: { badges } });

  await createNotification({
    userId: req.user._id,
    title: "Eco Challenge Completed!",
    message: `You earned +${challenge.points} eco-points for "${challenge.title}".`,
    type: "challenge",
    relatedId: challenge._id,
  });

  res.status(201).json({
    success: true,
    message: "Challenge completed",
    earnedPoints: challenge.points,
    badges,
    progress,
  });
});

export const getLeaderboard = asyncHandler(async (req, res) => {
  const rows = await UserProgress.find()
    .populate("userId", "name city areaType role badges isActive")
    .sort({ totalPoints: -1, streak: -1 })
    .limit(20);

  const leaderboard = rows
    .filter((r) => r.userId && r.userId.role !== "admin" && r.userId.isActive !== false)
    .map((r, index) => ({
      rank: index + 1,
      userId: r.userId._id,
      name: r.userId.name,
      city: r.userId.city,
      areaType: r.userId.areaType,
      totalPoints: r.totalPoints,
      streak: r.streak,
      completedCount: r.completedChallenges?.length || 0,
      badges: r.userId.badges || [],
    }));

  res.json({ success: true, leaderboard });
});

export const getChallengeHistory = asyncHandler(async (req, res) => {
  const history = await ChallengeSubmission.find({ userId: req.user._id })
    .populate("challengeId", "title category points description")
    .sort({ createdAt: -1 });

  res.json({ success: true, history });
});
