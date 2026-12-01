import { asyncHandler } from "../middleware/asyncHandler.js";
import AIChatHistory from "../models/AIChatHistory.js";
import Groq from "groq-sdk";
import dotenv from "dotenv";
import { sanitizeText } from "../utils/helpers.js";

dotenv.config();

function getGroqClient() {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;
  return new Groq({ apiKey: key });
}

export const chatWithGroq = asyncHandler(async (req, res) => {
  const message = sanitizeText(req.body.message || "", 2000);
  const language = req.body.language;
  const sessionId = req.body.sessionId;

  if (!message) {
    res.status(400);
    throw new Error("message is required");
  }

  const locale = language === "Hindi" || language === "hi" ? "Hindi" : "English";

  let chatDoc = null;
  if (sessionId && /^[0-9a-fA-F]{24}$/.test(sessionId)) {
    chatDoc = await AIChatHistory.findOne({ _id: sessionId, userId: req.user._id });
  }

  const priorMessages = (chatDoc?.messages || []).slice(-8).map((m) => ({
    role: m.role === "bot" ? "assistant" : "user",
    content: m.text,
  }));

  const groq = getGroqClient();
  if (!groq) {
    res.status(503);
    throw new Error("AI Assistant is not configured on the server (missing GROQ_API_KEY).");
  }

  const systemPrompt = `You are Setu, the official eco-assistant for EcoSetu ("Clean Today, Green Tomorrow – Together").
Your role is to guide citizens and sanitation workers on:
1. Waste segregation (wet/organic, dry/recyclable, e-waste, hazardous waste) and home composting.
2. Recycling best practices and reducing single-use plastics.
3. Water conservation, rainwater harvesting, and preventing stagnant water.
4. Environmental awareness, public sanitation hygiene, and eco-friendly daily habits.
5. How to use the EcoSetu platform:
   - Citizens can report sanitation issues with a map pin & photo on the "Report Issue" page (/app/report) and track them via their Tracking ID.
   - Citizens can complete Daily & Weekly Eco Challenges (/app/challenges) to earn Eco Points, badges, and climb the leaderboard.
   - Admins review reports, approve sanitation workers, and assign cleanup tasks.

Important boundaries:
- You are an advisory assistant only. NEVER claim or pretend that you have directly filed, approved, assigned, or resolved a sanitation complaint in the database. Instead, guide the user to the Report Issue page or Tracking section.
- Respond in ${locale}. If responding in Hindi, use clear Devanagari script (or natural Hindi as requested).
- Keep responses practical, structured, concise, and encouraging.`;

  const modelCandidates = [
    process.env.GROQ_MODEL,
    "qwen/qwen3.8-27b",
    "openai/gpt-oss-20b",
    "openai/gpt-oss-120b",
  ].filter(Boolean);

  try {
    let reply = "";
    let lastError = null;

    for (const model of modelCandidates) {
      try {
        const chatCompletion = await groq.chat.completions.create({
          messages: [
            { role: "system", content: systemPrompt },
            ...priorMessages,
            { role: "user", content: message },
          ],
          model,
          temperature: 0.6,
          max_tokens: 1024,
          top_p: 1,
          stream: false,
        });

        const candidateReply = chatCompletion.choices[0]?.message?.content?.trim();
        if (candidateReply) {
          reply = candidateReply;
          break;
        }
      } catch (err) {
        lastError = err;
        if (err?.status === 404 || err?.status === 400) {
          continue;
        }
        throw err;
      }
    }

    if (!reply) {
      if (lastError) throw lastError;
      reply = "I'm sorry, I couldn't process that right now.";
    }

    if (!chatDoc) {
      chatDoc = await AIChatHistory.create({
        userId: req.user._id,
        title: message.slice(0, 45),
        language: locale,
        messages: [
          { role: "user", text: message, timestamp: new Date() },
          { role: "bot", text: reply, timestamp: new Date() },
        ],
      });
    } else {
      chatDoc.language = locale;
      chatDoc.messages.push(
        { role: "user", text: message, timestamp: new Date() },
        { role: "bot", text: reply, timestamp: new Date() }
      );
      await chatDoc.save();
    }

    res.json({
      success: true,
      reply,
      sessionId: chatDoc._id,
      session: chatDoc,
    });
  } catch (error) {
    console.error("Groq API Error:", error?.message || error);
    res.status(502);
    throw new Error("AI Assistant is temporarily busy. Please try again in a moment.");
  }
});

export const getChatHistory = asyncHandler(async (req, res) => {
  const sessions = await AIChatHistory.find({ userId: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(20);

  res.json({ success: true, sessions });
});

export const deleteChatSession = asyncHandler(async (req, res) => {
  const session = await AIChatHistory.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!session) {
    res.status(404);
    throw new Error("Chat session not found");
  }

  res.json({ success: true, message: "Chat history deleted" });
});
