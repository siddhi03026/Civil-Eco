import jwt from "jsonwebtoken";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { asyncHandler } from "./asyncHandler.js";

export const protect = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("Not authorized, token missing");
  }

  const token = authHeader.split(" ")[1];
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(401);
    throw new Error("Not authorized, invalid or expired token");
  }

  const user = await User.findById(decoded.id).select("-password");

  if (!user) {
    res.status(401);
    throw new Error("Not authorized, user not found");
  }

  if (user.isActive === false) {
    res.status(403);
    throw new Error("Account is deactivated. Contact administrator.");
  }

  if (user.role === "worker") {
    const profile = await WorkerProfile.findOne({ userId: user._id });
    if (!profile || profile.approvalStatus !== "approved") {
      res.status(403);
      throw new Error("Worker account is not approved yet.");
    }
    req.workerProfile = profile;
  }

  req.user = user;
  next();
});

export const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    res.status(403);
    throw new Error("Forbidden: insufficient permissions");
  }

  const expandedRoles = new Set(roles);
  if (expandedRoles.has("user") || expandedRoles.has("citizen")) {
    expandedRoles.add("user");
    expandedRoles.add("citizen");
  }

  if (!expandedRoles.has(req.user.role)) {
    res.status(403);
    throw new Error("Forbidden: insufficient permissions");
  }
  next();
};
