import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Issue from "../models/Issue.js";
import UserProgress from "../models/UserProgress.js";
import Challenge from "../models/Challenge.js";
import ChallengeSubmission from "../models/ChallengeSubmission.js";
import Notification from "../models/Notification.js";
import AIChatHistory from "../models/AIChatHistory.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createNotification } from "../services/notificationService.js";
import { sanitizeText } from "../utils/helpers.js";

export const getAllUsers = asyncHandler(async (req, res) => {
  const { q, role, status, city } = req.query;
  const filter = { role: { $ne: "admin" } };

  if (role && role !== "all") {
    if (role === "citizen" || role === "user") {
      filter.role = { $in: ["user", "citizen"] };
    } else {
      filter.role = role;
    }
  }

  if (status === "active") filter.isActive = { $ne: false };
  if (status === "inactive") filter.isActive = false;
  if (city && city !== "all") filter.city = new RegExp(sanitizeText(city, 80), "i");

  if (q) {
    const regex = new RegExp(sanitizeText(String(q), 80), "i");
    filter.$or = [{ name: regex }, { email: regex }, { city: regex }, { mobile: regex }];
  }

  const users = await User.find(filter).select("-password").sort({ createdAt: -1 });
  const workerProfiles = await WorkerProfile.find({
    userId: { $in: users.filter((u) => u.role === "worker").map((u) => u._id) },
  });
  const workerMap = new Map(workerProfiles.map((wp) => [wp.userId.toString(), wp]));

  const enriched = users.map((u) => ({
    ...u.toObject(),
    isActive: u.isActive !== false,
    workerProfile: workerMap.get(u._id.toString()) || null,
  }));

  res.json({ success: true, count: enriched.length, users: enriched });
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id).select("-password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (user.role === "admin") {
    res.status(400);
    throw new Error("Cannot deactivate admin accounts");
  }

  const nextState = req.body.isActive !== undefined ? Boolean(req.body.isActive) : user.isActive === false;
  user.isActive = nextState;
  await user.save();

  res.json({
    success: true,
    message: `Account ${nextState ? "activated" : "deactivated"}`,
    user,
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }
  if (user.role === "admin") {
    res.status(400);
    throw new Error("Admin users cannot be deleted");
  }

  await Promise.all([
    Issue.deleteMany({ userId: user._id }),
    Issue.updateMany({ assignedWorker: user._id }, { $set: { assignedWorker: null } }),
    UserProgress.deleteOne({ userId: user._id }),
    WorkerProfile.deleteOne({ userId: user._id }),
    ChallengeSubmission.deleteMany({ userId: user._id }),
    Notification.deleteMany({ userId: user._id }),
    AIChatHistory.deleteMany({ userId: user._id }),
    user.deleteOne(),
  ]);

  res.json({ success: true, message: "User and related data deleted" });
});

export const getWorkersAdmin = asyncHandler(async (req, res) => {
  const { approvalStatus } = req.query;
  const filter = {};
  if (approvalStatus && approvalStatus !== "all") {
    filter.approvalStatus = approvalStatus;
  }

  const workers = await WorkerProfile.find(filter)
    .populate("userId", "-password")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: workers.length, workers });
});

export const reviewWorkerAdmin = asyncHandler(async (req, res) => {
  const { status, rejectionReason } = req.body;
  if (!["approved", "rejected"].includes(status)) {
    res.status(400);
    throw new Error("Status must be approved or rejected");
  }

  const profile = await WorkerProfile.findById(req.params.id).populate("userId", "name email");
  if (!profile) {
    res.status(404);
    throw new Error("Worker application not found");
  }

  profile.approvalStatus = status;
  profile.rejectionReason = status === "rejected" ? sanitizeText(rejectionReason || "", 300) : "";
  profile.reviewedBy = req.user._id;
  profile.reviewedAt = new Date();
  await profile.save();

  await createNotification({
    userId: profile.userId._id,
    title: `Worker Application ${status === "approved" ? "Approved" : "Rejected"}`,
    message:
      status === "approved"
        ? "Congratulations! Your Sanitation Worker account is approved. You can now log in to your Worker Dashboard."
        : `Your worker application was rejected.${profile.rejectionReason ? ` Reason: ${profile.rejectionReason}` : ""}`,
    type: "worker",
    relatedId: profile._id,
  });

  res.json({ success: true, message: `Worker ${status}`, worker: profile });
});

export const getAllIssuesAdmin = asyncHandler(async (req, res) => {
  const { category, city, severity, status, q } = req.query;
  const filter = {};

  if (category && category !== "all") filter.issueType = category;
  if (city && city !== "all") filter.city = new RegExp(sanitizeText(String(city), 80), "i");
  if (severity && severity !== "all") filter.severity = severity;
  if (status && status !== "all") filter.status = status;
  if (q) {
    const regex = new RegExp(sanitizeText(String(q), 80), "i");
    filter.$or = [
      { trackingId: regex },
      { title: regex },
      { description: regex },
      { issueType: regex },
      { city: regex },
      { address: regex },
    ];
  }

  const issues = await Issue.find(filter)
    .populate("userId", "name email mobile city state country areaType role")
    .populate("assignedWorker", "name email mobile city")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: issues.length, issues });
});

export const getAdminAnalytics = asyncHandler(async (req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [monthlyRaw, categoryRaw, cityRaw, statusRaw, workersRaw] = await Promise.all([
    Issue.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: "$createdAt" }, month: { $month: "$createdAt" } },
          reported: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $eq: ["$status", "pending"] }, 1, 0] } },
        },
      },
      { $sort: { "_id.year": 1, "_id.month": 1 } },
    ]),
    Issue.aggregate([
      { $group: { _id: "$issueType", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Issue.aggregate([
      { $match: { city: { $ne: "" } } },
      {
        $group: {
          _id: "$city",
          total: { $sum: 1 },
          resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
          pending: { $sum: { $cond: [{ $ne: ["$status", "resolved"] }, 1, 0] } },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
    Issue.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    WorkerProfile.find({ approvalStatus: "approved" })
      .populate("userId", "name city")
      .sort({ points: -1 })
      .limit(8),
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const monthlyIssues = monthlyRaw.map((m) => ({
    month: `${monthNames[(m._id.month - 1) % 12]} ${String(m._id.year).slice(-2)}`,
    reported: m.reported,
    resolved: m.resolved,
    pending: m.pending,
  }));

  const categoryBreakdown = categoryRaw.map((c) => ({
    category: c._id || "Other",
    count: c.count,
  }));

  const cityStats = cityRaw.map((c) => ({
    city: c._id,
    total: c.total,
    resolved: c.resolved,
    pending: c.pending,
  }));

  const statusBreakdown = statusRaw.map((s) => ({
    status: s._id,
    count: s.count,
  }));

  const workerPerformance = workersRaw
    .filter((w) => w.userId)
    .map((w) => ({
      name: w.userId.name,
      city: w.userId.city,
      completed: w.completedTasks?.length || 0,
      assigned: w.assignedTasks?.length || 0,
      points: w.points || 0,
    }));

  res.json({
    success: true,
    analytics: {
      monthlyIssues,
      categoryBreakdown,
      cityStats,
      statusBreakdown,
      workerPerformance,
    },
  });
});

// Admin Challenge CRUD
export const createChallengeAdmin = asyncHandler(async (req, res) => {
  const title = sanitizeText(req.body.title || "", 140);
  const description = sanitizeText(req.body.description || "", 600);
  const category = req.body.category || "Daily";
  const points = Number(req.body.points);
  const requiresProof = Boolean(req.body.requiresProof);
  const startDate = req.body.startDate ? new Date(req.body.startDate) : new Date();
  const endDate = req.body.endDate ? new Date(req.body.endDate) : undefined;

  if (!title || !description || !points || points < 1) {
    res.status(400);
    throw new Error("Title, description, and valid points are required");
  }

  const challenge = await Challenge.create({
    title,
    description,
    category,
    points,
    requiresProof,
    startDate,
    endDate,
    isActive: true,
  });

  res.status(201).json({ success: true, challenge });
});

export const updateChallengeAdmin = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findById(req.params.id);
  if (!challenge) {
    res.status(404);
    throw new Error("Challenge not found");
  }

  if (req.body.title !== undefined) challenge.title = sanitizeText(req.body.title, 140);
  if (req.body.description !== undefined) challenge.description = sanitizeText(req.body.description, 600);
  if (req.body.category !== undefined) challenge.category = req.body.category;
  if (req.body.points !== undefined) challenge.points = Math.max(1, Number(req.body.points));
  if (req.body.requiresProof !== undefined) challenge.requiresProof = Boolean(req.body.requiresProof);
  if (req.body.isActive !== undefined) challenge.isActive = Boolean(req.body.isActive);

  await challenge.save();
  res.json({ success: true, challenge });
});

export const deleteChallengeAdmin = asyncHandler(async (req, res) => {
  const challenge = await Challenge.findByIdAndDelete(req.params.id);
  if (!challenge) {
    res.status(404);
    throw new Error("Challenge not found");
  }
  res.json({ success: true, message: "Challenge deleted" });
});
