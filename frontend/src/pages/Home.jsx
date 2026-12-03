import { useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AiChatPanel from "../components/AiChatPanel";
import VocabularyPanel from "../components/VocabularyPanel";
import ProfilePanel from "../components/ProfilePanel";
import LanguageSelection from "../components/LanguageSelection";
import LearningSession from "../components/LearningSession";
import ChatPractice from "../components/ChatPractice";
import HomeworkPanel from "../components/HomeworkPanel";
import HelpPanel from "../components/HelpPanel";

export default function Home() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("chat");
  const [pendingPrompt, setPendingPrompt] = useState("");

  // Learning states
  const [selectedLanguage, setSelectedLanguage] = useState(null);
  const [learningPhase, setLearningPhase] = useState("select"); // select, learning, practice, complete
  const [learnedWords, setLearnedWords] = useState([]);
  const [currentSessionWords, setCurrentSessionWords] = useState([]);
  const [allLearnedWords, setAllLearnedWords] = useState([]);

  const handleAskAiAboutWord = (prompt) => {
    setPendingPrompt(prompt);
    setActiveTab("chat");
  };

  const handleLanguageSelect = useCallback((language) => {
    setSelectedLanguage(language);
    setLearningPhase("learning");
  }, []);

  const handleLearningComplete = useCallback((sessionWords) => {
    const newWords = sessionWords.map(w => ({
      term: w.term,
      translation: w.translation,
      phonetic: w.phonetic,
      partOfSpeech: w.partOfSpeech,
      example: w.example,
      category: w.category
    }));
    
    setCurrentSessionWords(newWords);
    setAllLearnedWords(prev => [...prev, ...newWords]);
    setLearningPhase("practice");
  }, []);

  const handleNextSession = useCallback(() => {
    setLearningPhase("learning");
    setCurrentSessionWords([]);
  }, []);

  const handleStartChatPractice = useCallback(() => {
    setLearningPhase("practice");
  }, []);

  const handleGenerateHomework = useCallback(async (type, words, language) => {
    // This will be handled by ChatPractice component
    return null;
  }, []);

  const handleHomeworkStart = useCallback((homework) => {
    if (homework.prompt) {
      setPendingPrompt(homework.prompt);
      setActiveTab("chat");
      setLearningPhase("practice");
    }
  }, []);

  if (!user) {
    return (
      <main className="page-shell">
        <section className="landing-card">
          <div className="landing-header">
            <div className="brand-mark">LM</div>
            <p className="eyebrow">LEXIMIND AI PLATFORM</p>
            <h1>AI Chat + Smart Vocabulary + Til o'rganish</h1>
            <p className="muted">
              JWT va Google orqali xavfsiz ro'yxatdan o'ting, shaxsiy lug'atingizni yarating,
              3 tilda (O'zbek, Rus, Ingliz) til o'rganing va AI bilan amalda mashq qiling.
            </p>
            <div className="home-actions">
              <Link className="primary-btn link-btn" to="/login">
                Kirish (Login)
              </Link>
              <Link className="secondary-btn link-btn" to="/register">
                Ro'yxatdan o'tish
              </Link>
            </div>
          </div>

          <div className="feature-grid">
            <div className="feature-item">
              <span className="feature-tag">Auth & Google ID</span>
              <h3>JWT + Google OAuth</h3>
              <p>Access/Refresh token rotation va Google ID bilan tezkor kirish.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">Lug'at</span>
              <h3>Smart Vocabulary</h3>
              <p>So'zlarni saqlash, talaffuz tinglash, auto-tarjima va Flashcard mashqlar.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">Cheksiz Savollar</span>
              <h3>Resilient AI Chat</h3>
              <p>Xatolarsiz va takrorlanmaydigan, har qanday mavzuda aqlli javoblar.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">🌍 3 Til</span>
              <h3>O'zbek, Rus, Ingliz</h3>
              <p>Har bir til uchun 10 ta so'z, AI suhbat, vazifalar va testlar.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">🤖 AI Yordamchi</span>
              <h3>Shaxsiy AI Ustoz</h3>
              <p>Tushuntirish, tarjima, grammatika, testlar, uyga vazifalar - hammasi bitta joyda.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">📱 Responsive</span>
              <h3>Har qurilmada ishlaydi</h3>
              <p>Mobil, planshet, kompyuter - zamonaviy va qulay interfeys.</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="learning-shell">
      <header className="learning-header">
        <div className="learning-header-content">
          <div className="learning-brand">
            <div className="brand-mark sm" style={{ background: 'linear-gradient(135deg, #0ea5e9, #6366f1)' }}>LM</div>
            <div className="learning-brand-text">
              <strong>LexiMind AI</strong>
              <span>Til o'rganish · AI Chat · Lug'at · Vazifalar</span>
            </div>
          </div>

          <nav className="topbar-nav" style={{ background: 'transparent', padding: 0 }}>
            <button
              type="button"
              className={`nav-tab ${activeTab === "chat" ? "active" : ""}`}
              onClick={() => setActiveTab("chat")}
            >
              AI Chat
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "vocab" ? "active" : ""}`}
              onClick={() => setActiveTab("vocab")}
            >
              Lug'at
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "learn" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("learn");
                if (learningPhase === "select") setLearningPhase("select");
              }}
            >
              🎓 O'rganish
            </button>
            <button
              type="button"
              className={`nav-tab ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => setActiveTab("profile")}
            >
              Profil
            </button>
          </nav>

          <div className="topbar-user">
            {user.avatar ? (
              <img src={user.avatar} alt={user.name} className="avatar-sm" referrerPolicy="no-referrer" />
            ) : (
              <div className="avatar sm">{user.name?.charAt(0)?.toUpperCase()}</div>
            )}
            <div className="topbar-user-meta">
              <strong>{user.name}</strong>
              <span>{user.googleId ? `Google ID: ${user.googleId.slice(0, 8)}...` : user.email}</span>
            </div>
            <button type="button" className="secondary-btn compact-btn" onClick={logout}>
              Chiqish
            </button>
          </div>
        </div>
      </header>

      <main className="learning-main">
        {activeTab === "chat" && (
          <AiChatPanel
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={() => setPendingPrompt("")}
          />
        )}

        {activeTab === "vocab" && <VocabularyPanel onAskAiAboutWord={handleAskAiAboutWord} />}

        {activeTab === "learn" && (
          <div style={{ animation: 'fadeIn 0.4s ease' }}>
            {learningPhase === "select" && (
              <LanguageSelection
                onLanguageSelect={handleLanguageSelect}
                selectedLanguage={selectedLanguage}
              />
            )}

            {learningPhase === "learning" && selectedLanguage && (
              <LearningSession
                language={selectedLanguage.id}
                onComplete={handleStartChatPractice}
                onNextSession={handleNextSession}
              />
            )}

            {learningPhase === "practice" && selectedLanguage && (
              <>
                <ChatPractice
                  language={selectedLanguage.id}
                  learnedWords={currentSessionWords.length > 0 ? currentSessionWords : allLearnedWords}
                  onGenerateHomework={handleGenerateHomework}
                />
                <HomeworkPanel
                  language={selectedLanguage.id}
                  learnedWords={currentSessionWords.length > 0 ? currentSessionWords : allLearnedWords}
                  onStartHomework={handleHomeworkStart}
                />
              </>
            )}

            {(learningPhase === "practice" || learningPhase === "learning") && selectedLanguage && (
              <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                gap: '12px', 
                marginTop: '24px', 
                paddingTop: '20px',
                borderTop: '1px solid #e5eaf4'
              }}>
                <button
                  className="session-btn secondary"
                  onClick={() => {
                    setLearningPhase("select");
                    setSelectedLanguage(null);
                    setCurrentSessionWords([]);
                  }}
                >
                  ← Tilni o'zgartirish
                </button>
                <button
                  className="session-btn primary"
                  onClick={() => {
                    setLearningPhase("learning");
                    setCurrentSessionWords([]);
                  }}
                >
                  Yangi sessiya (10 ta so'z)
                </button>
              </div>
            )}
          </div>
        )}

        {activeTab === "profile" && <ProfilePanel user={user} onLogout={logout} />}
      </main>

      <HelpPanel
        onAskAI={(prompt) => {
          setPendingPrompt(prompt);
          setActiveTab("chat");
        }}
        language={selectedLanguage?.id || "uz"}
        learnedWords={allLearnedWords}
      />
    </div>
  );
}