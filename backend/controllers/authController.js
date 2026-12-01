import jwt from "jsonwebtoken";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { notifyAdmins } from "../services/notificationService.js";
import { isValidEmail, sanitizeText } from "../utils/helpers.js";

const signToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

const formatUserPayload = (user, workerProfile = null) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  address: user.address || "",
  city: user.city,
  state: user.state,
  country: user.country,
  areaType: user.areaType,
  role: user.role,
  isActive: user.isActive !== false,
  badges: user.badges || [],
  settings: user.settings,
  createdAt: user.createdAt,
  ...(workerProfile
    ? {
        workerProfile: {
          approvalStatus: workerProfile.approvalStatus,
          points: workerProfile.points,
          badges: workerProfile.badges,
        },
      }
    : {}),
});

export const register = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name, 100);
  const email = sanitizeText(req.body.email, 150).toLowerCase();
  const mobile = sanitizeText(req.body.mobile, 30);
  const address = sanitizeText(req.body.address || "", 250);
  const city = sanitizeText(req.body.city, 100);
  const state = sanitizeText(req.body.state || "India", 100);
  const country = sanitizeText(req.body.country || "India", 100);
  const areaType = req.body.areaType === "rural" ? "rural" : "urban";
  const password = String(req.body.password || "");
  const confirmPassword = req.body.confirmPassword;

  if (!name || !email || !mobile || !city || !password) {
    res.status(400);
    throw new Error("Name, email, mobile, city, and password are required");
  }

  if (!isValidEmail(email)) {
    res.status(400);
    throw new Error("Please enter a valid email address");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters");
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    res.status(400);
    throw new Error("Passwords do not match");
  }

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(409);
    throw new Error("Email already registered");
  }

  // Public registration creates Citizen accounts only (never Admin).
  const user = await User.create({
    name,
    email,
    mobile,
    address,
    city,
    state,
    country,
    areaType,
    password,
    role: "user",
    isActive: true,
  });

  const token = signToken(user._id, user.role);
  res.status(201).json({
    success: true,
    message: "Registered successfully",
    token,
    user: formatUserPayload(user),
  });
});

export const registerWorker = asyncHandler(async (req, res) => {
  const name = sanitizeText(req.body.name, 100);
  const email = sanitizeText(req.body.email, 150).toLowerCase();
  const mobile = sanitizeText(req.body.mobile, 30);
  const address = sanitizeText(req.body.address || "", 250);
  const city = sanitizeText(req.body.city, 100);
  const state = sanitizeText(req.body.state || "India", 100);
  const country = sanitizeText(req.body.country || "India", 100);
  const areaType = req.body.areaType === "rural" ? "rural" : "urban";
  const govIdType = sanitizeText(req.body.govIdType || "Government ID", 60);
  const password = String(req.body.password || "");
  const confirmPassword = req.body.confirmPassword;

  if (!name || !email || !mobile || !address || !city || !password) {
    res.status(400);
    throw new Error("All worker registration fields including address are required");
  }

  if (!isValidEmail(email)) {
    res.status(400);
    throw new Error("Please enter a valid email address");
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error("Password must be at least 6 characters");
  }

  if (confirmPassword !== undefined && confirmPassword !== password) {
    res.status(400);
    throw new Error("Passwords do not match");
  }

  if (!req.file) {
    res.status(400);
    throw new Error("Government ID proof upload is required");
  }

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(409);
    throw new Error("Email already registered");
  }

  const user = await User.create({
    name,
    email,
    mobile,
    address,
    city,
    state,
    country,
    areaType,
    password,
    role: "worker",
    isActive: true,
  });

  const workerProfile = await WorkerProfile.create({
    userId: user._id,
    govIdType,
    govIdProof: `/uploads/${req.file.filename}`,
    approvalStatus: "pending",
  });

  await notifyAdmins({
    title: "New Worker Registration",
    message: `${user.name} (${user.city}) applied as a Sanitation Worker and awaits approval.`,
    type: "worker",
    relatedId: workerProfile._id,
  });

  res.status(201).json({
    success: true,
    pendingApproval: true,
    message: "Worker registration submitted! Your account is pending admin approval.",
    user: formatUserPayload(user, workerProfile),
  });
});

export const login = asyncHandler(async (req, res) => {
  const email = sanitizeText(req.body.email || "", 150).toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    res.status(401);
    throw new Error("Invalid credentials");
  }

  if (user.isActive === false) {
    res.status(403);
    throw new Error("Your account has been deactivated. Please contact admin.");
  }

  let workerProfile = null;
  if (user.role === "worker") {
    workerProfile = await WorkerProfile.findOne({ userId: user._id });
    if (!workerProfile || workerProfile.approvalStatus === "pending") {
      res.status(403);
      throw new Error("Your worker account is pending admin approval.");
    }
    if (workerProfile.approvalStatus === "rejected") {
      res.status(403);
      throw new Error(
        workerProfile.rejectionReason
          ? `Worker application rejected: ${workerProfile.rejectionReason}`
          : "Your worker application was rejected by admin."
      );
    }
  }

  const token = signToken(user._id, user.role);
  res.json({
    success: true,
    token,
    user: formatUserPayload(user, workerProfile),
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const email = sanitizeText(req.body.email || "", 150).toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    res.status(400);
    throw new Error("Email and password are required");
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    res.status(401);
    throw new Error("Invalid admin credentials");
  }

  if (user.role !== "admin") {
    res.status(403);
    throw new Error("Access denied. This portal is restricted to administrators.");
  }

  if (user.isActive === false) {
    res.status(403);
    throw new Error("Admin account is deactivated.");
  }

  const token = signToken(user._id, user.role);
  res.json({
    success: true,
    token,
    user: formatUserPayload(user),
  });
});
