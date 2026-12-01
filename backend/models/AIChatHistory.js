import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "bot"], required: true },
    text: { type: String, required: true, trim: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const aiChatHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, trim: true, default: "New Chat" },
    language: { type: String, enum: ["English", "Hindi"], default: "English" },
    messages: { type: [chatMessageSchema], default: [] },
  },
  { timestamps: true }
);

const AIChatHistory = mongoose.model("AIChatHistory", aiChatHistorySchema);
export default AIChatHistory;
