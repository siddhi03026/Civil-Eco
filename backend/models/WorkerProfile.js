import mongoose from "mongoose";

const workerBadgeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    earnedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const workerProfileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    govIdType: { type: String, trim: true, default: "Government ID" },
    govIdProof: { type: String, required: true },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
      index: true,
    },
    rejectionReason: { type: String, trim: true, default: "" },
    assignedTasks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Issue" }],
    completedTasks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Issue" }],
    points: { type: Number, default: 0 },
    badges: { type: [workerBadgeSchema], default: [] },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    reviewedAt: { type: Date },
  },
  { timestamps: true }
);

const WorkerProfile = mongoose.model("WorkerProfile", workerProfileSchema);
export default WorkerProfile;
