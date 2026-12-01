import mongoose from "mongoose";

const challengeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, unique: true, trim: true },
    description: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ["Daily", "Weekly", "Habit", "Home", "Social", "Community"],
      default: "Daily",
    },
    points: { type: Number, required: true, min: 1 },
    startDate: { type: Date, default: Date.now },
    endDate: { type: Date },
    requiresProof: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true }
);

const Challenge = mongoose.model("Challenge", challengeSchema);
export default Challenge;
