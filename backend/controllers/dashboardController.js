import Issue from "../models/Issue.js";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import UserProgress from "../models/UserProgress.js";
import Announcement from "../models/Announcement.js";
import ChallengeSubmission from "../models/ChallengeSubmission.js";
import Notification from "../models/Notification.js";
import { asyncHandler } from "../middleware/asyncHandler.js";

export const getDashboard = asyncHandler(async (req, res) => {
  const isAdmin = req.user.role === "admin";

  if (isAdmin) {
    const [
      totalCitizens,
      totalWorkers,
      pendingWorkers,
      totalIssues,
      resolved,
      pending,
      approved,
      assigned,
      inProgress,
      rejected,
      cityStats,
    ] = await Promise.all([
      User.countDocuments({ role: { $in: ["user", "citizen"] } }),
      User.countDocuments({ role: "worker" }),
      WorkerProfile.countDocuments({ approvalStatus: "pending" }),
      Issue.countDocuments(),
      Issue.countDocuments({ status: "resolved" }),
      Issue.countDocuments({ status: "pending" }),
      Issue.countDocuments({ status: "approved" }),
      Issue.countDocuments({ status: "assigned" }),
      Issue.countDocuments({ status: "in-progress" }),
      Issue.countDocuments({ status: "rejected" }),
      Issue.aggregate([
        { $match: { city: { $ne: "" } } },
        {
          $group: {
            _id: "$city",
            total: { $sum: 1 },
            resolved: { $sum: { $cond: [{ $eq: ["$status", "resolved"] }, 1, 0] } },
          },
        },
        { $sort: { total: -1 } },
        { $limit: 8 },
      ]),
    ]);

    return res.json({
      success: true,
      dashboard: {
        totalUsers: totalCitizens + totalWorkers,
        totalCitizens,
        totalWorkers,
        pendingWorkerApprovals: pendingWorkers,
        totalIssues,
        issueStatus: {
          resolved,
          pending,
          approved,
          assigned,
          inProgress,
          rejected,
        },
        cityStats: cityStats.map((c) => ({
          city: c._id,
          total: c.total,
          resolved: c.resolved,
        })),
      },
    });
  }

  // Citizen Dashboard
  const userId = req.user._id;
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalIssues,
    resolvedIssues,
    pendingIssues,
    inProgressIssues,
    assignedIssues,
    approvedIssues,
    rejectedIssues,
    progress,
    recentIssues,
    announcements,
    recentSubmissions,
    recentNotifications,
    recent7dIssues,
  ] = await Promise.all([
    Issue.countDocuments({ userId }),
    Issue.countDocuments({ userId, status: "resolved" }),
    Issue.countDocuments({ userId, status: "pending" }),
    Issue.countDocuments({ userId, status: "in-progress" }),
    Issue.countDocuments({ userId, status: "assigned" }),
    Issue.countDocuments({ userId, status: "approved" }),
    Issue.countDocuments({ userId, status: "rejected" }),
    UserProgress.findOne({ userId }).populate("completedChallenges", "title points category"),
    Issue.find({ userId })
      .populate("assignedWorker", "name mobile")
      .sort({ createdAt: -1 })
      .limit(5),
    Announcement.find({ isPublished: true }).sort({ publishedAt: -1 }).limit(5),
    ChallengeSubmission.find({ userId, createdAt: { $gte: sevenDaysAgo } }).populate("challengeId", "title points"),
    Notification.find({ userId }).sort({ createdAt: -1 }).limit(8),
    Issue.find({ userId, createdAt: { $gte: sevenDaysAgo } }).select("createdAt"),
  ]);

  // Build real 7-day activity series from DB records
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weeklyMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const dt = new Date();
    dt.setDate(dt.getDate() - i);
    const key = dt.toISOString().slice(0, 10);
    weeklyMap.set(key, { d: dayNames[dt.getDay()], points: 0, reports: 0 });
  }
  for (const sub of recentSubmissions) {
    const key = new Date(sub.createdAt).toISOString().slice(0, 10);
    if (weeklyMap.has(key)) {
      weeklyMap.get(key).points += sub.pointsAwarded || 0;
    }
  }
  for (const iss of recent7dIssues) {
    const key = new Date(iss.createdAt).toISOString().slice(0, 10);
    if (weeklyMap.has(key)) {
      weeklyMap.get(key).reports += 1;
      weeklyMap.get(key).points += 10; // activity points for reporting
    }
  }

  const activityHistory = [
    ...recentIssues.map((i) => ({
      id: `issue-${i._id}`,
      kind: "issue",
      title: `Reported: ${i.title || i.issueType}`,
      subtitle: `${i.trackingId || ""} · ${i.status}`,
      date: i.createdAt,
    })),
    ...recentSubmissions.map((s) => ({
      id: `sub-${s._id}`,
      kind: "challenge",
      title: `Completed: ${s.challengeId?.title || "Eco Challenge"}`,
      subtitle: `+${s.pointsAwarded} eco-points`,
      date: s.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 8);

  res.json({
    success: true,
    dashboard: {
      totalIssues,
      issueStatus: {
        resolved: resolvedIssues,
        pending: pendingIssues,
        approved: approvedIssues,
        assigned: assignedIssues,
        inProgress: inProgressIssues + assignedIssues,
        rawInProgress: inProgressIssues,
        rejected: rejectedIssues,
      },
      userProgress: progress || {
        completedChallenges: [],
        totalPoints: 0,
        streak: 0,
      },
      badges: req.user.badges || [],
      recentIssues,
      announcements,
      weeklyActivity: Array.from(weeklyMap.values()),
      activityHistory,
      recentNotifications,
    },
  });
});
