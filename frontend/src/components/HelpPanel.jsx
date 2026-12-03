import { useState, useRef, useEffect } from "react";

const HELP_OPTIONS = [
  {
    id: "chat",
    title: "AI bilan suhbatlashish",
    description: "Istalgan mavzada savol bering, tushuntirish so'rang",
    icon: "💬",
    color: "chat"
  },
  {
    id: "explain",
    title: "So'z va mavzularni tushuntirish",
    description: "Qiyin so'zlar, grammatika qoidalarini oddin til bilan",
    icon: "📖",
    color: "explain"
  },
  {
    id: "translate",
    title: "Tarjima qilish",
    description: "Matn, gap yoki so'zlarni kerakli tilga tarjima",
    icon: "🔄",
    color: "translate"
  },
  {
    id: "grammar",
    title: "Grammatika yordami",
    description: "Tushunarsiz qoidalar, istisnolar, misollar",
    icon: "📚",
    color: "grammar"
  },
  {
    id: "examples",
    title: "Misollar tuzish",
    description: "So'zlar uchun hayotiy, amaliy misol gaplar",
    icon: "✨",
    color: "examples"
  },
  {
    id: "quiz",
    title: "Test va mashqlar",
    description: "Bilimingizni tekshirish uchun mini testlar",
    icon: "🧠",
    color: "quiz"
  },
  {
    id: "homework",
    title: "Uyga vazifa yaratish",
    description: "Shaxsiy vazifalar, mashqlar rejalashtirish",
    icon: "📝",
    color: "homework"
  },
  {
    id: "pronounce",
    title: "Talaffuz yordami",
    description: "So'zlarni to'g'ri o'qish, og'iz sekslari",
    icon: "🔊",
    color: "pronounce"
  }
];

export default function HelpPanel({ onAskAI, language, learnedWords }) {
  const [isOpen, setIsOpen] = useState(false);
  const [selectedHelp, setSelectedHelp] = useState(null);
  const dropdownRef = useRef(null);
  const toggleRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target) &&
          toggleRef.current && !toggleRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleHelpClick = (help) => {
    setSelectedHelp(help);
    setIsOpen(false);
    
    const prompts = {
      chat: "Salom! Menga bugun nima haqida gaplashmoqchisiz?",
      explain: `Menga qanday so'z yoki mavzuni tushuntirishimni xohlaysiz? O'zbek tilida savol bering.`,
      translate: "Nimani tarjima qilmoqchisiz? Matnni yuboring va qaysi tilga tarjima kerakligini yozing.",
      grammar: "Qaysi grammatika qoidasida yordam kerak? Mavzuni yozing, men oddin til bilan tushuntiraman.",
      examples: "Qaysi so'z uchun misol gaplar kerak? So'zni yozing, men 5-10 ta hayotiy misol beraman.",
      quiz: "Meni testdan o'tkazing! Qaysi mavzuda (yangi so'zlar, grammatika, umumiy) test xohlaysiz?",
      homework: "Bugun uchun uyga vazifa tayyorlang. Qanday turdagi mashq xohlaysiz?",
      pronounce: "Qaysi so'zni to'g'ri o'qishni o'rganmoqchisiz? So'zni yozing, men talaffuz ko'rsataman."
    };

    if (onAskAI) {
      onAskAI(prompts[help.id] || prompts.chat);
    }
  };

  return (
    <div className="help-panel" ref={dropdownRef}>
      <button
        ref={toggleRef}
        type="button"
        className="help-toggle"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Yordam paneli"
        aria-expanded={isOpen}
      >
        {isOpen ? '✕' : '?'}
      </button>

      {isOpen && (
        <div className="help-dropdown" role="menu">
          <div className="help-dropdown-header">
            <span>❓</span>
            Qanday yordam kerak?
          </div>
          <div className="help-dropdown-list" role="listbox">
            {HELP_OPTIONS.map((help) => (
              <button
                key={help.id}
                type="button"
                className="help-dropdown-item"
                onClick={() => handleHelpClick(help)}
                role="option"
              >
                <div className={`help-dropdown-icon ${help.color}`}>{help.icon}</div>
                <div className="help-dropdown-text">
                  <div className="help-dropdown-title">{help.title}</div>
                  <div className="help-dropdown-desc">{help.description}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}