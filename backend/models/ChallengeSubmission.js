import mongoose from "mongoose";

const challengeSubmissionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    challengeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Challenge",
      required: true,
      index: true,
    },
    proofText: { type: String, trim: true, default: "" },
    proofImage: { type: String, default: "" },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved",
    },
    pointsAwarded: { type: Number, default: 0 },
  },
  { timestamps: true }
);

challengeSubmissionSchema.index({ userId: 1, challengeId: 1 }, { unique: true });

const ChallengeSubmission = mongoose.model("ChallengeSubmission", challengeSubmissionSchema);
export default ChallengeSubmission;
