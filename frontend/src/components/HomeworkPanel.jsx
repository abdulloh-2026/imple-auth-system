import { useState, useCallback } from "react";
import api from "../services/api";
import MarkdownRenderer from "./MarkdownRenderer";

const HOMEWORK_TYPES = [
  {
    id: "chat",
    title: "AI bilan suhbat mashqi",
    description: "O'rgangan so'zlaringizni ishlatib AI bilan muloqot qiling",
    icon: "💬",
    color: "type-chat",
    prompt: "Let's practice a conversation using my learned words. Start a simple dialogue and correct my mistakes."
  },
  {
    id: "write",
    title: "Yozish mashqi",
    description: "Yangi so'zlardan foydalanib qisqa matn yozing",
    icon: "✍️",
    color: "type-write",
    prompt: "Give me a writing exercise using my learned words. I'll write a short paragraph and you correct it."
  },
  {
    id: "translate",
    title: "Tarjima mashqi",
    description: "Gaplarni o'rgangan tilga tarjima qiling",
    icon: "🔄",
    color: "type-translate",
    prompt: "Give me 5 sentences to translate into my target language using the words I learned."
  },
  {
    id: "quiz",
    title: "Mini test",
    description: "Bilimingizni sinovdan o'tkazing",
    icon: "🧠",
    color: "type-quiz",
    prompt: "Create a quiz with 5 questions testing my knowledge of the words I learned today."
  },
  {
    id: "grammar",
    title: "Grammatika tushuntiruvi",
    description: "Mavzuga oid grammatika qoidalarini o'rganing",
    icon: "📚",
    color: "type-chat",
    prompt: "Explain the grammar rules related to the words I learned, with examples."
  },
  {
    id: "listen",
    title: "Tinglash mashqi",
    description: "So'zlarni eshitib, yozib ko'ring",
    icon: "🎧",
    color: "type-write",
    prompt: "Create a listening exercise: read out sentences with my learned words so I can practice."
  }
];

export default function HomeworkPanel({ language, learnedWords, onStartHomework }) {
  const [generating, setGenerating] = useState(null);
  const [generatedHomework, setGeneratedHomework] = useState(null);

  const handleStartHomework = useCallback(async (type) => {
    setGenerating(type.id);
    try {
      const response = await api.post("/api/chat/message", {
        message: type.prompt,
        customApiKey: "",
        context: {
          language,
          learnedWords: learnedWords.map(w => ({ term: w.term, translation: w.translation })),
          type: "homework",
          homeworkType: type.id
        }
      });

      const homework = {
        id: type.id,
        title: type.title,
        type: type.id,
        content: response.data.reply?.content || response.data.text || "Vazifa yaratilmadi",
        prompt: type.prompt
      };

      setGeneratedHomework(homework);
      if (onStartHomework) {
        onStartHomework(homework);
      }
    } catch (error) {
      console.error("Homework generation error:", error);
      // Fallback homework
      const fallbackHomework = {
        id: type.id,
        title: type.title,
        type: type.id,
        content: `**${type.title}**\n\n${type.description}\n\nAI hozircha javob bera olmadi. Iltimos, keyinroq qayta urinib ko'ring.`,
        prompt: type.prompt
      };
      setGeneratedHomework(fallbackHomework);
      if (onStartHomework) {
        onStartHomework(fallbackHomework);
      }
    } finally {
      setGenerating(null);
    }
  }, [language, learnedWords, onStartHomework]);

  return (
    <div className="homework-panel">
      <div className="homework-header">
        <h3>📝 Uyga vazifalar va mashqlar</h3>
        {generatedHomework && (
          <button
            type="button"
            className="secondary-btn compact-btn"
            onClick={() => setGeneratedHomework(null)}
            style={{ padding: '6px 12px' }}
          >
            Yopish
          </button>
        )}
      </div>

      {generatedHomework ? (
        <div className="homework-list">
          <div className="homework-item">
            <div className={`homework-icon ${HOMEWORK_TYPES.find(t => t.id === generatedHomework.id)?.color || 'type-chat'}`}>
              {HOMEWORK_TYPES.find(t => t.id === generatedHomework.id)?.icon || '📝'}
            </div>
            <div className="homework-content">
              <h4 className="homework-title">{generatedHomework.title}</h4>
              <div className="md-body" style={{ marginTop: '8px' }}>
                <MarkdownRenderer content={generatedHomework.content} />
              </div>
              <button
                type="button"
                className="homework-btn primary"
                onClick={() => onStartHomework?.(generatedHomework)}
                style={{ marginTop: '12px' }}
              >
                AI bilan boshlash
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="homework-list">
          {HOMEWORK_TYPES.map((type) => (
            <div key={type.id} className="homework-item">
              <div className={`homework-icon ${type.color}`}>{type.icon}</div>
              <div className="homework-content">
                <h4 className="homework-title">{type.title}</h4>
                <p className="homework-desc">{type.description}</p>
                <button
                  type="button"
                  className="homework-btn primary"
                  onClick={() => handleStartHomework(type)}
                  disabled={generating === type.id}
                >
                  {generating === type.id ? "Tayyorlanmoqda..." : "Boshlash"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}