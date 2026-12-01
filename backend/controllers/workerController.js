import Issue from "../models/Issue.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createNotification, notifyAdmins } from "../services/notificationService.js";
import { computeWorkerBadges, sanitizeText } from "../utils/helpers.js";

export const getWorkerDashboard = asyncHandler(async (req, res) => {
  const workerId = req.user._id;

  const [profile, tasks] = await Promise.all([
    WorkerProfile.findOne({ userId: workerId }),
    Issue.find({ assignedWorker: workerId })
      .populate("userId", "name mobile city address")
      .sort({ updatedAt: -1 }),
  ]);

  const assignedCount = tasks.filter((t) => t.status === "assigned").length;
  const inProgressCount = tasks.filter((t) => t.status === "in-progress").length;
  const completedCount = tasks.filter((t) => t.status === "resolved").length;
  const pendingAcceptanceCount = tasks.filter((t) => t.status === "assigned" && !t.workerAccepted).length;

  res.json({
    success: true,
    dashboard: {
      totalAssigned: tasks.length,
      assignedCount,
      inProgressCount,
      completedCount,
      pendingAcceptanceCount,
      points: profile?.points || 0,
      badges: profile?.badges || [],
      approvalStatus: profile?.approvalStatus || "approved",
      recentTasks: tasks.slice(0, 6),
    },
  });
});

export const getWorkerTasks = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = { assignedWorker: req.user._id };

  if (status && status !== "all") {
    filter.status = status;
  }

  const tasks = await Issue.find(filter)
    .populate("userId", "name mobile city address")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: tasks.length, tasks });
});

export const acceptWorkerTask = asyncHandler(async (req, res) => {
  const issue = await Issue.findOne({
    _id: req.params.id,
    assignedWorker: req.user._id,
  });

  if (!issue) {
    res.status(404);
    throw new Error("Assigned task not found");
  }

  issue.workerAccepted = true;
  if (issue.status === "assigned") {
    issue.status = "in-progress";
  }

  issue.statusHistory.push({
    status: issue.status,
    changedBy: req.user._id,
    role: "worker",
    note: `${req.user.name} accepted the task and started work`,
    timestamp: new Date(),
  });

  await issue.save();

  await Promise.all([
    createNotification({
      userId: issue.userId,
      title: `Task Accepted: ${issue.trackingId || ""}`,
      message: `Sanitation worker ${req.user.name} accepted your report and is working on it.`,
      type: "issue",
      relatedId: issue._id,
    }),
    notifyAdmins({
      title: `Task Accepted: ${issue.trackingId || ""}`,
      message: `${req.user.name} accepted task ${issue.trackingId || issue._id}.`,
      type: "worker",
      relatedId: issue._id,
    }),
  ]);

  const populated = await Issue.findById(issue._id).populate("userId", "name mobile city address");
  res.json({ success: true, message: "Task accepted", task: populated });
});

export const updateWorkerTask = asyncHandler(async (req, res) => {
  const issue = await Issue.findOne({
    _id: req.params.id,
    assignedWorker: req.user._id,
  });

  if (!issue) {
    res.status(404);
    throw new Error("Assigned task not found");
  }

  const { status, workerNotes } = req.body;
  const allowed = ["assigned", "in-progress", "resolved"];
  if (status && !allowed.includes(status)) {
    res.status(400);
    throw new Error("Workers can only set status to assigned, in-progress, or resolved");
  }

  const beforeFiles = req.files?.beforeImages || [];
  const afterFiles = req.files?.afterImages || [];

  for (const f of beforeFiles) {
    issue.beforeImages.push(`/uploads/${f.filename}`);
  }
  for (const f of afterFiles) {
    issue.afterImages.push(`/uploads/${f.filename}`);
  }

  if (workerNotes !== undefined) {
    issue.workerNotes = sanitizeText(workerNotes, 1000);
  }

  const prevStatus = issue.status;
  if (status) {
    issue.status = status;
    issue.workerAccepted = true;
    if (status === "resolved") {
      issue.resolvedAt = new Date();
    }
    issue.statusHistory.push({
      status,
      changedBy: req.user._id,
      role: "worker",
      note: sanitizeText(workerNotes || `Worker updated status to ${status}`, 300),
      timestamp: new Date(),
    });
  }

  await issue.save();

  if (status === "resolved" && prevStatus !== "resolved") {
    const profile = await WorkerProfile.findOne({ userId: req.user._id });
    if (profile) {
      const alreadyCompleted = profile.completedTasks.some(
        (id) => id.toString() === issue._id.toString()
      );
      if (!alreadyCompleted) {
        profile.completedTasks.push(issue._id);
        profile.assignedTasks = profile.assignedTasks.filter(
          (id) => id.toString() !== issue._id.toString()
        );
        profile.points += 25;
        profile.badges = computeWorkerBadges(profile.completedTasks.length, profile.points);
        await profile.save();
      }
    }

    await Promise.all([
      createNotification({
        userId: issue.userId,
        title: `Issue Resolved: ${issue.trackingId || ""}`,
        message: `Great news! "${issue.title || issue.issueType}" has been resolved by ${req.user.name}.`,
        type: "issue",
        relatedId: issue._id,
      }),
      notifyAdmins({
        title: `Task Completed: ${issue.trackingId || ""}`,
        message: `${req.user.name} marked "${issue.title || issue.issueType}" as resolved.`,
        type: "worker",
        relatedId: issue._id,
      }),
    ]);
  } else if (status && status !== prevStatus) {
    await createNotification({
      userId: issue.userId,
      title: `Work Update: ${issue.trackingId || ""}`,
      message: `Your issue "${issue.title || issue.issueType}" status changed to ${status}.`,
      type: "issue",
      relatedId: issue._id,
    });
  }

  const populated = await Issue.findById(issue._id).populate("userId", "name mobile city address");
  res.json({ success: true, message: "Task updated successfully", task: populated });
});
