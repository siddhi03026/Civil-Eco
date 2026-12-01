import express from "express";
import { getPublishedAnnouncements } from "../controllers/announcementController.js";

const router = express.Router();

router.get("/", getPublishedAnnouncements);

export default router;
