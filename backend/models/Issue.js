import mongoose from "mongoose";
import crypto from "crypto";

const messageSchema = new mongoose.Schema(
  {
    sender: { type: String, enum: ["admin", "user", "worker"], required: true },
    text: { type: String, required: true, trim: true },
    voice: { type: Boolean, default: false },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const statusHistorySchema = new mongoose.Schema(
  {
    status: {
      type: String,
      enum: ["pending", "approved", "assigned", "in-progress", "resolved", "rejected"],
      required: true,
    },
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    role: { type: String, default: "system" },
    note: { type: String, trim: true, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const issueSchema = new mongoose.Schema(
  {
    trackingId: { type: String, unique: true, sparse: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, default: "" },
    image: { type: String },
    images: { type: [String], default: [] },
    description: { type: String, required: true, trim: true },
    issueType: { type: String, required: true, trim: true, index: true },
    address: { type: String, trim: true, default: "" },
    city: { type: String, trim: true, default: "", index: true },
    landmark: { type: String, trim: true, default: "" },
    location: {
      latitude: { type: Number, required: true },
      longitude: { type: Number, required: true },
    },
    severity: { type: String, enum: ["low", "medium", "high"], default: "medium", index: true },
    status: {
      type: String,
      enum: ["pending", "approved", "assigned", "in-progress", "resolved", "rejected"],
      default: "pending",
      index: true,
    },
    assignedWorker: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    workerAccepted: { type: Boolean, default: false },
    beforeImages: { type: [String], default: [] },
    afterImages: { type: [String], default: [] },
    workerNotes: { type: String, trim: true, default: "" },
    rejectionReason: { type: String, trim: true, default: "" },
    resolvedAt: { type: Date },
    statusHistory: { type: [statusHistorySchema], default: [] },
    responses: { type: [messageSchema], default: [] },
  },
  { timestamps: true }
);

issueSchema.pre("validate", function ensureTrackingAndTitle(next) {
  if (!this.trackingId) {
    const year = new Date().getFullYear();
    const code = crypto.randomBytes(3).toString("hex").toUpperCase();
    this.trackingId = `ECO-${year}-${code}`;
  }
  if (!this.title && this.issueType) {
    this.title = this.issueType;
  }
  if (this.isNew && (!this.statusHistory || this.statusHistory.length === 0)) {
    this.statusHistory = [
      {
        status: this.status || "pending",
        changedBy: this.userId,
        role: "citizen",
        note: "Issue reported by citizen",
        timestamp: new Date(),
      },
    ];
  }
  next();
});

const Issue = mongoose.model("Issue", issueSchema);
export default Issue;
