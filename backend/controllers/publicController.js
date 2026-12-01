import Issue from "../models/Issue.js";
import User from "../models/User.js";
import UserProgress from "../models/UserProgress.js";
import Announcement from "../models/Announcement.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { notifyAdmins } from "../services/notificationService.js";
import { isValidEmail, sanitizeText } from "../utils/helpers.js";

export const getPublicStats = asyncHandler(async (req, res) => {
  const [totalUsers, resolvedIssues, activeIssues, pointsAgg, announcements] = await Promise.all([
    User.countDocuments({ role: { $ne: "admin" } }),
    Issue.countDocuments({ status: "resolved" }),
    Issue.countDocuments({ status: { $ne: "rejected" } }),
    UserProgress.aggregate([
      { $group: { _id: null, total: { $sum: "$totalPoints" } } },
    ]),
    Announcement.find({ isPublished: true }).sort({ publishedAt: -1 }).limit(3),
  ]);

  const totalPoints = pointsAgg?.[0]?.total || 0;

  res.json({
    success: true,
    stats: {
      resolvedIssues,
      communities: totalUsers,
      totalPoints,
      activeIssues,
    },
    announcements,
  });
});

export const submitContactMessage = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name || "", 100);
  const email = sanitizeText(req.body.email || "", 150);
  const message = sanitizeText(req.body.message || "", 1500);

  if (!name || !email || !message) {
    res.status(400);
    throw new Error("Name, email, and message are required");
  }
  if (!isValidEmail(email)) {
    res.status(400);
    throw new Error("Valid email address is required");
  }

  await notifyAdmins({
    title: `Contact Inquiry from ${name}`,
    message: `${email}: ${message.slice(0, 180)}`,
    type: "system",
  });

  res.status(201).json({
    success: true,
    message: "Thank you for contacting EcoSetu! Our team has received your message.",
  });
});
