import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import MarkdownRenderer from "./MarkdownRenderer";

const QUICK_PROMPTS = [
  "Eynshteyn kim bo'lgan va nisbiylik nazariyasi nima?",
  "JWT (Access va Refresh token) qanday ishlaydi?",
  "(25 * 48) + sqrt(144) ni hisobla",
  "Lug'atimdagi so'zlardan mini test tuzib ber",
  "\"Resilient\" so'zini tarjima qil va 3 ta misol yoz"
];

const SOURCE_LABELS = {
  "pollinations-ai": "AI Gateway",
  "math-engine": "Matematika",
  "vocab-tutor": "Lug'at Ustoz",
  "dictionary-translator": "Tarjimon",
  "tech-guide": "Texnik Qo'llanma",
  "knowledge-search": "Bilim Bazasi",
  "smart-assistant": "Smart AI",
  groq: "Groq AI",
  openai: "OpenAI",
  openrouter: "OpenRouter"
};

function formatSourceLabel(source = "") {
  if (source.startsWith("gemini")) return "Gemini AI";
  return SOURCE_LABELS[source] || "AI";
}

export default function AiChatPanel({ pendingPrompt, onConsumePendingPrompt }) {
  const [threads, setThreads] = useState([]);
  const [activeThread, setActiveThread] = useState(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingThreads, setLoadingThreads] = useState(true);
  const [showKeyBox, setShowKeyBox] = useState(false);
  const [customApiKey, setCustomApiKey] = useState(
    () => localStorage.getItem("leximind_custom_ai_key") || ""
  );
  const [capabilities, setCapabilities] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const messagesEndRef = useRef(null);

  const loadThreads = async () => {
    try {
      const [threadsRes, statusRes] = await Promise.all([
        api.get("/api/chat/threads"),
        api.get("/api/chat/status")
      ]);
      const list = threadsRes.data.threads || [];
      setThreads(list);
      setCapabilities(statusRes.data);
      if (list.length > 0 && !activeThread) {
        const detail = await api.get(`/api/chat/threads/${list[0]._id}`);
        setActiveThread(detail.data.thread);
      }
    } catch {
      // Keep UI usable even if initial fetch fails
    } finally {
      setLoadingThreads(false);
    }
  };

  useEffect(() => {
    loadThreads();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeThread?.messages?.length, sending]);

  useEffect(() => {
    if (pendingPrompt) {
      sendQuestion(pendingPrompt, { forceNew: false });
      onConsumePendingPrompt?.();
    }
  }, [pendingPrompt]);

  const selectThread = async (threadId) => {
    setSidebarOpen(false);
    try {
      const { data } = await api.get(`/api/chat/threads/${threadId}`);
      setActiveThread(data.thread);
    } catch {
      // Ignore transient selection errors
    }
  };

  const startNewThread = () => {
    setActiveThread(null);
    setSidebarOpen(false);
  };

  const deleteThread = async (e, threadId) => {
    e.stopPropagation();
    try {
      await api.delete(`/api/chat/threads/${threadId}`);
      const next = threads.filter((t) => t._id !== threadId);
      setThreads(next);
      if (activeThread?._id === threadId) {
        if (next.length > 0) {
          selectThread(next[0]._id);
        } else {
          setActiveThread(null);
        }
      }
    } catch {
      // Ignore
    }
  };

  const saveCustomKey = (val) => {
    setCustomApiKey(val);
    if (val.trim()) {
      localStorage.setItem("leximind_custom_ai_key", val.trim());
    } else {
      localStorage.removeItem("leximind_custom_ai_key");
    }
  };

  const sendQuestion = async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    if (!textToSend) setInput("");
    setSending(true);

    const optimisticUserMsg = {
      _id: `tmp-u-${Date.now()}`,
      role: "user",
      content: trimmed,
      createdAt: new Date().toISOString()
    };

    const previousMessages = activeThread?.messages || [];
    setActiveThread((prev) => ({
      ...(prev || { _id: null, title: trimmed.slice(0, 40) }),
      messages: [...previousMessages, optimisticUserMsg]
    }));

    try {
      const { data } = await api.post("/api/chat/message", {
        threadId: activeThread?._id || undefined,
        message: trimmed,
        customApiKey: customApiKey.trim() || undefined
      });

      if (data.thread) {
        setActiveThread(data.thread);
        setThreads((prev) => {
          const exists = prev.some((t) => t._id === data.thread._id);
          const summary = {
            _id: data.thread._id,
            title: data.thread.title,
            messageCount: data.thread.messages.length,
            lastMessage: data.reply?.content?.slice(0, 80) || "",
            updatedAt: data.thread.updatedAt
          };
          if (exists) {
            return [summary, ...prev.filter((t) => t._id !== data.thread._id)];
          }
          return [summary, ...prev];
        });
      } else if (data.reply) {
        setActiveThread((prev) => ({
          ...(prev || { title: trimmed.slice(0, 40) }),
          messages: [...(prev?.messages || []), data.reply]
        }));
      }

      if (data.capabilities) setCapabilities(data.capabilities);
    } catch {
      const safeMsg = {
        _id: `tmp-a-${Date.now()}`,
        role: "assistant",
        source: "smart-assistant",
        content: `Savolingiz ("${trimmed}") qabul qilindi, ammo server bilan aloqa vaqtincha uzildi. Internet yoki backend holatini tekshirib qayta yuboring — suhbat tarixi saqlanadi.`,
        createdAt: new Date().toISOString()
      };
      setActiveThread((prev) => ({
        ...(prev || { title: trimmed.slice(0, 40) }),
        messages: [...(prev?.messages || []), safeMsg]
      }));
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion();
    }
  };

  const messages = activeThread?.messages || [];

  return (
    <div className="chat-layout">
      <aside className={`chat-sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="chat-sidebar-head">
          <button type="button" className="primary-btn compact-btn" onClick={startNewThread}>
            + Yangi suhbat
          </button>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen(false)}
            aria-label="Yopish"
          >
            ✕
          </button>
        </div>

        <div className="thread-list">
          {loadingThreads && <p className="muted-sm">Yuklanmoqda...</p>}
          {!loadingThreads && threads.length === 0 && (
            <p className="muted-sm">Hali suhbatlar yo'q. Birinchi savolingizni bering!</p>
          )}
          {threads.map((t) => (
            <div
              key={t._id}
              onClick={() => selectThread(t._id)}
              className={`thread-item ${activeThread?._id === t._id ? "active" : ""}`}
            >
              <div className="thread-info">
                <strong>{t.title}</strong>
                <span>{t.messageCount} xabar</span>
              </div>
              <button
                type="button"
                className="thread-del"
                onClick={(e) => deleteThread(e, t._id)}
                title="O'chirish"
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="chat-sidebar-foot">
          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={() => setShowKeyBox((v) => !v)}
          >
            {showKeyBox ? "Sozlamani yopish" : "API Kalit (ixtiyoriy)"}
          </button>
          {showKeyBox && (
            <div className="key-box">
              <label>Gemini / OpenAI / OpenRouter kaliti</label>
              <input
                type="password"
                placeholder="Kalitsiz ham ishlaydi..."
                value={customApiKey}
                onChange={(e) => saveCustomKey(e.target.value)}
              />
              <small>Bo'sh qoldirsangiz ham AI barcha savollarga javob beradi.</small>
            </div>
          )}
        </div>
      </aside>

      <section className="chat-main">
        <div className="chat-topbar">
          <div className="chat-topbar-left">
            <button
              type="button"
              className="secondary-btn compact-btn mobile-only"
              onClick={() => setSidebarOpen(true)}
            >
              Suhbatlar
            </button>
            <div>
              <h2>AI Chat Yordamchi</h2>
              <span className="status-pill">
                {capabilities?.mode || "Hybrid Multi-Engine Active"}
              </span>
            </div>
          </div>
          {messages.length > 0 && (
            <button type="button" className="secondary-btn compact-btn" onClick={startNewThread}>
              Toza sahifa
            </button>
          )}
        </div>

        <div className="chat-messages">
          {messages.length === 0 ? (
            <div className="chat-empty">
              <div className="empty-badge">AI</div>
              <h3>Istalgan savolingizni bering!</h3>
              <p>
                Fan, dasturlash, matematika, tarjima, lug'at mashqlari yoki kundalik savollar —
                har bir savolga alohida, aniq va takrorlanmaydigan javob olasiz.
              </p>
              <div className="prompt-chips">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="chip-btn"
                    onClick={() => sendQuestion(prompt)}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <div key={msg._id || idx} className={`chat-bubble-row ${msg.role}`}>
                <div className={`chat-bubble ${msg.role}`}>
                  <div className="bubble-meta">
                    <span>{msg.role === "user" ? "Siz" : "LexiMind AI"}</span>
                    {msg.role === "assistant" && msg.source && (
                      <span className="source-tag">{formatSourceLabel(msg.source)}</span>
                    )}
                  </div>
                  {msg.role === "assistant" ? (
                    <MarkdownRenderer content={msg.content} />
                  ) : (
                    <p className="user-msg-text">{msg.content}</p>
                  )}
                </div>
              </div>
            ))
          )}

          {sending && (
            <div className="chat-bubble-row assistant">
              <div className="chat-bubble assistant typing-bubble">
                <div className="bubble-meta">
                  <span>LexiMind AI</span>
                </div>
                <div className="typing-dots">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <form
          className="chat-composer"
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion();
          }}
        >
          <textarea
            rows={1}
            placeholder="Istalgan savolingizni yozing... (Enter — yuborish, Shift+Enter — yangi qator)"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <button type="submit" className="primary-btn send-btn" disabled={sending || !input.trim()}>
            {sending ? "Yozmoqda..." : "Yuborish"}
          </button>
        </form>
      </section>
    </div>
  );
}
