import ChatThread from "../models/ChatThread.js";
import User from "../models/User.js";
import Word from "../models/Word.js";
import { generateAiReply, getAiCapabilities } from "../services/aiService.js";

function summarizeThread(thread) {
  const lastMsg = thread.messages[thread.messages.length - 1];
  return {
    _id: thread._id,
    title: thread.title,
    messageCount: thread.messages.length,
    lastMessage: lastMsg ? lastMsg.content.slice(0, 80) : "",
    updatedAt: thread.updatedAt,
    createdAt: thread.createdAt
  };
}

export const getStatus = (_req, res) => {
  return res.json(getAiCapabilities());
};

export const listThreads = async (req, res) => {
  try {
    const threads = await ChatThread.find({ user: req.userId }).sort({ updatedAt: -1 });
    return res.json({ threads: threads.map(summarizeThread) });
  } catch (error) {
    console.error("List threads error:", error);
    return res.json({ threads: [] });
  }
};

export const createThread = async (req, res) => {
  try {
    const title = req.body?.title?.trim() || "Yangi suhbat";
    const thread = await ChatThread.create({
      user: req.userId,
      title,
      messages: []
    });
    return res.status(201).json({ thread });
  } catch (error) {
    console.error("Create thread error:", error);
    return res.status(500).json({ message: "Suhbat yaratishda xatolik." });
  }
};

export const getThread = async (req, res) => {
  try {
    const thread = await ChatThread.findOne({ _id: req.params.id, user: req.userId });
    if (!thread) {
      return res.status(404).json({ message: "Suhbat topilmadi." });
    }
    return res.json({ thread });
  } catch (error) {
    console.error("Get thread error:", error);
    return res.status(500).json({ message: "Suhbatni yuklashda xatolik." });
  }
};

export const deleteThread = async (req, res) => {
  try {
    const deleted = await ChatThread.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!deleted) {
      return res.status(404).json({ message: "Suhbat topilmadi." });
    }
    return res.json({ message: "Suhbat o'chirildi." });
  } catch (error) {
    console.error("Delete thread error:", error);
    return res.status(500).json({ message: "Suhbatni o'chirishda xatolik." });
  }
};

export const sendMessage = async (req, res) => {
  const rawMessage = (req.body?.message || "").trim();
  const threadId = req.body?.threadId;
  const customApiKey = (req.body?.customApiKey || "").trim();

  if (!rawMessage) {
    return res.status(400).json({ message: "Savol matnini kiriting." });
  }

  try {
    const [user, userWords] = await Promise.all([
      User.findById(req.userId).select("name email"),
      Word.find({ user: req.userId }).sort({ createdAt: -1 }).limit(30)
    ]);

    let thread = threadId
      ? await ChatThread.findOne({ _id: threadId, user: req.userId })
      : null;

    if (!thread) {
      const autoTitle = rawMessage.length > 42 ? `${rawMessage.slice(0, 42)}...` : rawMessage;
      thread = await ChatThread.create({
        user: req.userId,
        title: autoTitle,
        messages: []
      });
    } else if (thread.messages.length === 0 || thread.title === "Yangi suhbat") {
      thread.title = rawMessage.length > 42 ? `${rawMessage.slice(0, 42)}...` : rawMessage;
    }

    const history = thread.messages.map((m) => ({
      role: m.role,
      content: m.content
    }));

    let aiResult;
    try {
      aiResult = await generateAiReply({
        message: rawMessage,
        history,
        user,
        userWords,
        customApiKey
      });
    } catch (aiErr) {
      console.error("AI generation recovered:", aiErr);
      aiResult = {
        text: `Savolingiz ("${rawMessage.slice(0, 60)}") qabul qilindi. Hozir qisqa tahlil tayyorlashda kichik uzilish bo'ldi — savolingizni biroz boshqacha shaklda yuboring yoki aniqlashtiruvchi tafsilot qo'shing, darhol javob beraman.`,
        source: "recovery"
      };
    }

    thread.messages.push({ role: "user", content: rawMessage, source: "user" });
    thread.messages.push({ role: "assistant", content: aiResult.text, source: aiResult.source });
    await thread.save();

    return res.json({
      thread,
      reply: thread.messages[thread.messages.length - 1],
      capabilities: getAiCapabilities()
    });
  } catch (error) {
    console.error("Chat sendMessage fallback:", error);
    // Guarantee no 500 failure to the user
    return res.json({
      thread: null,
      reply: {
        role: "assistant",
        content: `Savolingizni oldim: "${rawMessage}". Hozir serverda vaqtincha bandlik kuzatildi, lekin yana yuborsangiz suhbatni davom ettiramiz.`,
        source: "safe-fallback",
        createdAt: new Date().toISOString()
      }
    });
  }
};
