import Issue from "../models/Issue.js";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { createNotification, notifyAdmins } from "../services/notificationService.js";
import { sanitizeText } from "../utils/helpers.js";

export const createIssue = asyncHandler(async (req, res) => {
  const title = sanitizeText(req.body.title || req.body.issueType || "", 160);
  const description = sanitizeText(req.body.description || "", 2000);
  const issueType = sanitizeText(req.body.issueType || "", 100);
  const severity = ["low", "medium", "high"].includes(req.body.severity) ? req.body.severity : "medium";
  const address = sanitizeText(req.body.address || req.body.location || "", 250);
  const city = sanitizeText(req.body.city || req.user.city || "", 100);
  const landmark = sanitizeText(req.body.landmark || "", 150);
  const latitude = Number(req.body.latitude);
  const longitude = Number(req.body.longitude);

  if (!description || !issueType || Number.isNaN(latitude) || Number.isNaN(longitude)) {
    res.status(400);
    throw new Error("description, issueType, latitude, longitude are required");
  }

  const uploadedPaths = [];
  if (req.file) {
    uploadedPaths.push(`/uploads/${req.file.filename}`);
  }
  if (Array.isArray(req.files)) {
    for (const f of req.files) {
      uploadedPaths.push(`/uploads/${f.filename}`);
    }
  }

  const issue = await Issue.create({
    userId: req.user._id,
    title: title || issueType,
    image: uploadedPaths[0],
    images: uploadedPaths,
    description,
    issueType,
    severity,
    address,
    city,
    landmark,
    location: { latitude, longitude },
    status: "pending",
    statusHistory: [
      {
        status: "pending",
        changedBy: req.user._id,
        role: req.user.role === "admin" ? "admin" : "citizen",
        note: "Report submitted",
        timestamp: new Date(),
      },
    ],
  });

  await notifyAdmins({
    title: `New Issue: ${issue.trackingId}`,
    message: `${req.user.name} reported "${issue.title}" in ${city || "Unknown city"} (${severity} severity).`,
    type: "issue",
    relatedId: issue._id,
  });

  res.status(201).json({ success: true, issue });
});

export const getAllIssues = asyncHandler(async (req, res) => {
  const issues = await Issue.find()
    .populate("userId", "name email mobile city state country areaType role")
    .populate("assignedWorker", "name mobile email city")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: issues.length, issues });
});

export const getUserIssues = asyncHandler(async (req, res) => {
  const issues = await Issue.find({ userId: req.user._id })
    .populate("assignedWorker", "name mobile city")
    .sort({ createdAt: -1 });

  res.json({ success: true, count: issues.length, issues });
});

export const trackIssue = asyncHandler(async (req, res) => {
  const query = sanitizeText(req.params.trackingId || "", 80);
  if (!query) {
    res.status(400);
    throw new Error("Tracking ID is required");
  }

  const isObjectId = /^[0-9a-fA-F]{24}$/.test(query);
  const issue = await Issue.findOne(
    isObjectId ? { $or: [{ trackingId: query.toUpperCase() }, { _id: query }] } : { trackingId: query.toUpperCase() }
  )
    .populate("userId", "name city")
    .populate("assignedWorker", "name mobile city");

  if (!issue) {
    res.status(404);
    throw new Error("Issue not found with that Tracking ID");
  }

  const isOwner = issue.userId?._id?.toString() === req.user._id.toString();
  const isAssignedWorker = issue.assignedWorker?._id?.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAssignedWorker && !isAdmin) {
    res.status(403);
    throw new Error("You are not authorized to view full tracking for this report");
  }

  res.json({ success: true, issue });
});

export const updateIssueStatus = asyncHandler(async (req, res) => {
  const { status, note, rejectionReason } = req.body;
  const allowed = ["pending", "approved", "assigned", "in-progress", "resolved", "rejected"];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error("Invalid status");
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }

  issue.status = status;
  if (status === "rejected") {
    issue.rejectionReason = sanitizeText(rejectionReason || note || "Invalid or duplicate report", 300);
  }
  if (status === "resolved") {
    issue.resolvedAt = new Date();
  }

  issue.statusHistory.push({
    status,
    changedBy: req.user._id,
    role: req.user.role,
    note: sanitizeText(note || rejectionReason || `Status updated to ${status}`, 300),
    timestamp: new Date(),
  });

  await issue.save();

  await createNotification({
    userId: issue.userId,
    title: `Report ${issue.trackingId || ""} ${status}`,
    message: `Your issue "${issue.title || issue.issueType}" is now ${status}.${note ? ` Note: ${sanitizeText(note, 120)}` : ""}`,
    type: "issue",
    relatedId: issue._id,
  });

  const populated = await Issue.findById(issue._id)
    .populate("userId", "name email mobile city state country areaType role")
    .populate("assignedWorker", "name mobile email city");

  res.json({ success: true, message: "Issue status updated", issue: populated });
});

export const assignWorkerToIssue = asyncHandler(async (req, res) => {
  const { workerId, note } = req.body;
  if (!workerId) {
    res.status(400);
    throw new Error("workerId is required");
  }

  const [issue, worker, workerProfile] = await Promise.all([
    Issue.findById(req.params.id),
    User.findById(workerId),
    WorkerProfile.findOne({ userId: workerId }),
  ]);

  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }

  if (!worker || worker.role !== "worker" || worker.isActive === false) {
    res.status(404);
    throw new Error("Active sanitation worker not found");
  }

  if (!workerProfile || workerProfile.approvalStatus !== "approved") {
    res.status(400);
    throw new Error("Worker must be approved before assignment");
  }

  issue.assignedWorker = worker._id;
  issue.workerAccepted = false;
  issue.status = "assigned";
  issue.statusHistory.push({
    status: "assigned",
    changedBy: req.user._id,
    role: "admin",
    note: sanitizeText(note || `Assigned to ${worker.name}`, 300),
    timestamp: new Date(),
  });

  await issue.save();

  await WorkerProfile.updateOne(
    { _id: workerProfile._id },
    { $addToSet: { assignedTasks: issue._id } }
  );

  await Promise.all([
    createNotification({
      userId: worker._id,
      title: `New Task Assigned: ${issue.trackingId || ""}`,
      message: `You have been assigned "${issue.title || issue.issueType}" in ${issue.city || "your area"}.`,
      type: "issue",
      relatedId: issue._id,
    }),
    createNotification({
      userId: issue.userId,
      title: `Worker Assigned: ${issue.trackingId || ""}`,
      message: `${worker.name} has been assigned to resolve your report "${issue.title || issue.issueType}".`,
      type: "issue",
      relatedId: issue._id,
    }),
  ]);

  const populated = await Issue.findById(issue._id)
    .populate("userId", "name email mobile city state country areaType role")
    .populate("assignedWorker", "name mobile email city");

  res.json({ success: true, message: `Assigned to ${worker.name}`, issue: populated });
});

export const respondToIssue = asyncHandler(async (req, res) => {
  const text = sanitizeText(req.body.text || "", 1000);
  const voice = Boolean(req.body.voice);
  if (!text) {
    res.status(400);
    throw new Error("Response text is required");
  }

  const issue = await Issue.findById(req.params.id);
  if (!issue) {
    res.status(404);
    throw new Error("Issue not found");
  }

  const isOwner = issue.userId.toString() === req.user._id.toString();
  const isAssignedWorker = issue.assignedWorker && issue.assignedWorker.toString() === req.user._id.toString();
  const isAdmin = req.user.role === "admin";

  if (!isOwner && !isAssignedWorker && !isAdmin) {
    res.status(403);
    throw new Error("Not allowed to respond to this issue");
  }

  const sender = isAdmin ? "admin" : isAssignedWorker ? "worker" : "user";
  issue.responses.push({
    sender,
    text,
    voice,
    timestamp: new Date(),
  });

  await issue.save();

  if (sender === "admin" || sender === "worker") {
    await createNotification({
      userId: issue.userId,
      title: `New Reply on ${issue.trackingId || "Report"}`,
      message: text.slice(0, 140),
      type: "issue",
      relatedId: issue._id,
    });
  } else if (issue.assignedWorker) {
    await createNotification({
      userId: issue.assignedWorker,
      title: `Citizen Message on ${issue.trackingId || "Task"}`,
      message: text.slice(0, 140),
      type: "issue",
      relatedId: issue._id,
    });
  }

  res.status(201).json({
    success: true,
    message: "Response added",
    responses: issue.responses,
  });
});

export const getMapIssues = asyncHandler(async (req, res) => {
  const query = {};
  if (req.user.role === "worker") {
    query.assignedWorker = req.user._id;
  } else if (req.user.role !== "admin") {
    query.status = { $ne: "rejected" };
  }

  const data = await Issue.find(query, {
    trackingId: 1,
    title: 1,
    issueType: 1,
    city: 1,
    address: 1,
    "location.latitude": 1,
    "location.longitude": 1,
    severity: 1,
    status: 1,
    createdAt: 1,
  }).sort({ createdAt: -1 });

  const markers = data.map((item) => ({
    _id: item._id,
    trackingId: item.trackingId,
    title: item.title || item.issueType,
    issueType: item.issueType,
    city: item.city || "",
    address: item.address || "",
    latitude: item.location.latitude,
    longitude: item.location.longitude,
    severity: item.severity,
    status: item.status,
    createdAt: item.createdAt,
  }));

  res.json({ success: true, markers });
});
