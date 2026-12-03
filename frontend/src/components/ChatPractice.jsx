import { useState, useEffect, useRef, useCallback } from "react";
import api from "../services/api";
import MarkdownRenderer from "./MarkdownRenderer";

export default function ChatPractice({ language, learnedWords, onGenerateHomework }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef(null);
  const [homework, setHomework] = useState(null);

  const QUICK_PROMPTS = {
    uz: [
      "Ushbu so'zlardan birini tanlab, unga 3 ta misol gap tuzib ber",
      "Bu so'zlarni ishlatib, qisqa hikoya yozib ber",
      "So'zlarning talaffuzida qanday xatolar yuzaga kelishi mumkin?",
      "Bu mavzuda mini test tuzib ber",
      "Grammatik qoidalarni oddin til bilan tushuntir"
    ],
    ru: [
      "Сделай 3 примера с одним из этих слов",
      "Напиши короткую историю, используя эти слова",
      "Какие ошибки в произношении могут быть?",
      "Составь мини-тест по этой теме",
      "Объясни грамматические правила простым языком"
    ],
    en: [
      "Give me 3 examples using one of these words",
      "Write a short story using these words",
      "What pronunciation mistakes are common?",
      "Create a mini quiz on this topic",
      "Explain grammar rules in simple terms"
    ]
  };

  const prompts = QUICK_PROMPTS[language] || QUICK_PROMPTS.uz;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, sending]);

  const sendQuestion = useCallback(async (textToSend) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || sending) return;

    if (!textToSend) setInput("");
    setSending(true);
    setShowSuggestions(false);

    const optimisticUserMsg = {
      id: `user-${Date.now()}`,
      role: "user",
      content: trimmed,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, optimisticUserMsg]);

    try {
      const response = await api.post("/api/chat/message", {
        message: trimmed,
        threadId: undefined,
        customApiKey: "",
        context: {
          language,
          learnedWords: learnedWords.map(w => ({ term: w.term, translation: w.translation })),
          type: "practice"
        }
      });

      const aiMessage = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: response.data.reply?.content || response.data.text || "Javob kelmadi",
        source: response.data.reply?.source || response.data.source || "smart-assistant",
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev.slice(0, -1), aiMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorMsg = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: `Savolingiz qabul qilindi, lekin server bilan aloqa vaqtincha uzildi. Iltimos, qayta urinib ko'ring.`,
        source: "error",
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev.slice(0, -1), errorMsg]);
    } finally {
      setSending(false);
    }
  }, [input, language, learnedWords, sending]);

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendQuestion();
    }
  };

  const handleHomeworkClick = async (type) => {
    if (!onGenerateHomework) return;
    try {
      const hw = await onGenerateHomework(type, learnedWords, language);
      setHomework(hw);
    } catch (error) {
      console.error("Homework generation error:", error);
    }
  };

  return (
    <div className="chat-practice">
      <div className="chat-practice-header">
        <h3>🤖 AI bilan suhbatlashish</h3>
        <span className="status-pill" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff' }}>
          {learnedWords.length} ta so'z bilan
        </span>
      </div>

      <div className="chat-practice-messages">
        {messages.length === 0 && (
          <div className="chat-empty" style={{ padding: '40px 20px' }}>
            <div className="empty-badge" style={{ background: 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}>AI</div>
            <h3>O'rgangan so'zlaringiz bilan mashq qiling!</h3>
            <p style={{ marginBottom: '20px' }}>
              AI sizga yodlagan so'zlar yordamida suhbatlashadi, tushuntiradi va test beradi.
            </p>
            {showSuggestions && (
              <div className="prompt-chips">
                {prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    className="chip-btn"
                    onClick={() => sendQuestion(prompt)}
                    style={{ fontSize: '12px', padding: '8px 12px' }}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className={`chat-practice-message ${msg.role}`}>
            <div className={`chat-practice-avatar ${msg.role === 'user' ? 'user' : 'ai'}`}>
              {msg.role === 'user' ? '👤' : '🤖'}
            </div>
            <div className={`chat-practice-bubble ${msg.role}`}>
              {msg.role === 'assistant' ? (
                <MarkdownRenderer content={msg.content} />
              ) : (
                <p className="user-msg-text" style={{ margin: 0 }}>{msg.content}</p>
              )}
            </div>
          </div>
        ))}

        {sending && (
          <div className="chat-practice-message assistant">
            <div className="chat-practice-avatar ai">🤖</div>
            <div className="chat-practice-bubble ai typing-bubble">
              <div className="typing-dots">
                <span></span><span></span><span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-practice-input" onSubmit={(e) => { e.preventDefault(); sendQuestion(); }}>
        <textarea
          rows={1}
          placeholder="Savolingizni yozing... (Enter — yuborish, Shift+Enter — yangi qator)"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={sending}
        />
        <button
          type="submit"
          className="chat-practice-send"
          disabled={sending || !input.trim()}
        >
          {sending ? "Yozmoqda..." : "Yuborish"}
        </button>
      </form>

      {homework && (
        <div className="homework-panel" style={{ marginTop: '20px', animation: 'slideUp 0.3s ease' }}>
          <div className="homework-header">
            <h3>📝 Uyga vazifa</h3>
            <button
              type="button"
              className="secondary-btn compact-btn"
              onClick={() => setHomework(null)}
              style={{ padding: '6px 12px' }}
            >
              Yopish
            </button>
          </div>
          <div className="homework-list">
            <div className="homework-item">
              <div className="homework-icon type-chat">💬</div>
              <div className="homework-content">
                <h4 className="homework-title">{homework.title || "Uyga vazifa"}</h4>
                <p className="homework-desc">{homework.description || homework.content}</p>
                <button
                  type="button"
                  className="homework-btn primary"
                  onClick={() => sendQuestion(homework.prompt || "Bu vazifani bajarishimda yordam bering")}
                >
                  Boshlash
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}