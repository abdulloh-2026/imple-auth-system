import { useState } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";

const LANGUAGES = [
  {
    id: "uz",
    name: "O'zbek tili",
    nativeName: "O'zbek",
    flag: "🇺🇿",
    description: "O'zbek tilida 10 ta so'z o'rganing va amalda qo'llang",
    gradient: "linear-gradient(135deg, #0ea5e9, #6366f1)",
    wordsCount: 10
  },
  {
    id: "ru",
    name: "Rus tili",
    nativeName: "Русский",
    flag: "🇷🇺",
    description: "Rus tilida 10 ta so'z o'rganing va amalda qo'llang",
    gradient: "linear-gradient(135deg, #ef4444, #f97316)",
    wordsCount: 10
  },
  {
    id: "en",
    name: "Ingliz tili",
    nativeName: "English",
    flag: "🇬🇧",
    description: "Ingliz tilida 10 ta so'z o'rganing va amalda qo'llang",
    gradient: "linear-gradient(135deg, #10b981, #059669)",
    wordsCount: 10
  }
];

export default function LanguageSelection({ onLanguageSelect, selectedLanguage }) {
  const { user } = useAuth();
  const [hoveredLang, setHoveredLang] = useState(null);

  return (
    <div className="learning-session language-selection">
      <div className="session-header">
        <h2>Tilni tanlang</h2>
        <div className="learning-language-badge" style={{ background: selectedLanguage?.gradient || 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}>
          <span>{selectedLanguage?.flag || '🌐'}</span>
          <span>{selectedLanguage?.nativeName || 'Tanlanmagan'}</span>
        </div>
      </div>

      <h1>Qaysi tilni o'rganmoqchisiz?</h1>
      <p>Har bir til uchun 10 ta so'z o'rganib, AI bilan suhbatlashib, vazifalar bajarishingiz mumkin.</p>

      <div className="language-cards" role="list">
        {LANGUAGES.map((lang) => (
          <article
            key={lang.id}
            role="listitem"
            className={`language-card ${selectedLanguage?.id === lang.id ? 'selected' : ''}`}
            style={{
              '--card-gradient': lang.gradient
            }}
            onClick={() => onLanguageSelect(lang)}
            onMouseEnter={() => setHoveredLang(lang.id)}
            onMouseLeave={() => setHoveredLang(null)}
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onLanguageSelect(lang); }}}
          >
            {selectedLanguage?.id === lang.id && (
              <div className="check-icon" aria-hidden="true">✓</div>
            )}
            <div className="language-icon" aria-hidden="true">{lang.flag}</div>
            <h3>{lang.nativeName}</h3>
            <p>{lang.description}</p>
            <div className="learn-count">
              <span>{lang.wordsCount} ta so'z</span>
              <span>→</span>
              <span>AI suhbat</span>
            </div>
          </article>
        ))}
      </div>

      <div style={{ marginTop: '32px', padding: '20px', background: '#f5f7ff', borderRadius: '16px', border: '1px solid #e5eaf4' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: '700' }}>Qanday ishlaydi?</h3>
        <div style={{ display: 'flex', gap: '16px', justifyContent: 'center', flexWrap: 'wrap', fontSize: '14px', color: '#4b5563' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#0ea5e9', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '12px' }}>1</span>
            <span>Til tanlang</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#6366f1', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '12px' }}>2</span>
            <span>10 ta so'z o'rganing</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#10b981', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '12px' }}>3</span>
            <span>AI bilan suhbatlashing</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '28px', height: '28px', borderRadius: '50%', background: '#f59e0b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '700', fontSize: '12px' }}>4</span>
            <span>Vazifalar bajaring</span>
          </div>
        </div>
      </div>
    </div>
  );
}