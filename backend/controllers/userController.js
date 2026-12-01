import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { sanitizeText } from "../utils/helpers.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("-password");
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  let workerProfile = null;
  if (user.role === "worker") {
    workerProfile = await WorkerProfile.findOne({ userId: user._id });
  }

  res.json({ success: true, user, workerProfile });
});

export const updateUser = asyncHandler(async (req, res) => {
  const allowed = ["name", "mobile", "address", "city", "state", "country", "areaType"];
  const settingsAllowed = ["language", "voiceEnabled", "notifications"];

  const user = await User.findById(req.user._id);
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  for (const key of allowed) {
    if (req.body[key] !== undefined) {
      user[key] = key === "areaType"
        ? (req.body[key] === "rural" ? "rural" : "urban")
        : sanitizeText(String(req.body[key]), 200);
    }
  }

  if (req.body.settings && typeof req.body.settings === "object") {
    for (const key of settingsAllowed) {
      if (req.body.settings[key] !== undefined) {
        user.settings[key] = req.body.settings[key];
      }
    }
  }

  await user.save();
  res.json({
    success: true,
    message: "Profile updated",
    user: {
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
    },
  });
});
