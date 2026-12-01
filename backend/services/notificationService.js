import Notification from "../models/Notification.js";
import User from "../models/User.js";

export async function createNotification({ userId, title, message, type = "system", relatedId = "" }) {
  if (!userId) return null;
  try {
    return await Notification.create({
      userId,
      title,
      message,
      type,
      relatedId: relatedId ? String(relatedId) : "",
    });
  } catch {
    return null;
  }
}

export async function notifyAdmins({ title, message, type = "system", relatedId = "" }) {
  try {
    const admins = await User.find({ role: "admin", isActive: { $ne: false } }).select("_id");
    if (!admins.length) return;
    await Notification.insertMany(
      admins.map((a) => ({
        userId: a._id,
        title,
        message,
        type,
        relatedId: relatedId ? String(relatedId) : "",
      }))
    );
  } catch {
    // Non-blocking notification failure
  }
}

export async function notifyAllActiveCitizens({ title, message, type = "announcement", relatedId = "" }) {
  try {
    const users = await User.find({
      role: { $in: ["user", "citizen", "worker"] },
      isActive: { $ne: false },
    }).select("_id");
    if (!users.length) return;
    await Notification.insertMany(
      users.map((u) => ({
        userId: u._id,
        title,
        message,
        type,
        relatedId: relatedId ? String(relatedId) : "",
      }))
    );
  } catch {
    // Non-blocking
  }
}
