import Announcement from "../models/Announcement.js";
import { asyncHandler } from "../middleware/asyncHandler.js";
import { notifyAllActiveCitizens } from "../services/notificationService.js";
import { sanitizeText } from "../utils/helpers.js";

export const getPublishedAnnouncements = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find({ isPublished: true })
    .sort({ publishedAt: -1 })
    .limit(10);

  res.json({ success: true, announcements });
});

export const getAllAnnouncementsAdmin = asyncHandler(async (req, res) => {
  const announcements = await Announcement.find()
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 });

  res.json({ success: true, announcements });
});

export const createAnnouncement = asyncHandler(async (req, res) => {
  const title = sanitizeText(req.body.title || "", 180);
  const description = sanitizeText(req.body.description || "", 1500);
  const category = ["General", "Drive", "Alert", "Achievement"].includes(req.body.category)
    ? req.body.category
    : "General";
  const isPublished = req.body.isPublished !== undefined ? Boolean(req.body.isPublished) : true;

  if (!title || !description) {
    res.status(400);
    throw new Error("Title and description are required");
  }

  const announcement = await Announcement.create({
    title,
    description,
    category,
    isPublished,
    createdBy: req.user._id,
    publishedAt: new Date(),
  });

  if (isPublished) {
    await notifyAllActiveCitizens({
      title: `Announcement: ${title}`,
      message: description.slice(0, 140),
      type: "announcement",
      relatedId: announcement._id,
    });
  }

  res.status(201).json({ success: true, announcement });
});

export const updateAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findById(req.params.id);
  if (!announcement) {
    res.status(404);
    throw new Error("Announcement not found");
  }

  if (req.body.title !== undefined) announcement.title = sanitizeText(req.body.title, 180);
  if (req.body.description !== undefined) announcement.description = sanitizeText(req.body.description, 1500);
  if (req.body.category && ["General", "Drive", "Alert", "Achievement"].includes(req.body.category)) {
    announcement.category = req.body.category;
  }
  if (req.body.isPublished !== undefined) {
    announcement.isPublished = Boolean(req.body.isPublished);
  }

  await announcement.save();
  res.json({ success: true, announcement });
});

export const deleteAnnouncement = asyncHandler(async (req, res) => {
  const announcement = await Announcement.findByIdAndDelete(req.params.id);
  if (!announcement) {
    res.status(404);
    throw new Error("Announcement not found");
  }
  res.json({ success: true, message: "Announcement deleted" });
});
