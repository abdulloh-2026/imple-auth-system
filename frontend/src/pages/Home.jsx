import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AiChatPanel from "../components/AiChatPanel";
import VocabularyPanel from "../components/VocabularyPanel";
import ProfilePanel from "../components/ProfilePanel";

export default function Home() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState("chat");
  const [pendingPrompt, setPendingPrompt] = useState("");

  const handleAskAiAboutWord = (prompt) => {
    setPendingPrompt(prompt);
    setActiveTab("chat");
  };

  if (!user) {
    return (
      <main className="page-shell">
        <section className="landing-card">
          <div className="landing-header">
            <div className="brand-mark">LM</div>
            <p className="eyebrow">LEXIMIND AI PLATFORM</p>
            <h1>AI Chat + Smart Vocabulary</h1>
            <p className="muted">
              JWT va Google orqali xavfsiz ro‘yxatdan o‘ting, shaxsiy lug‘atingizni yarating
              va istalgan savolingizga aniq javob beruvchi AI yordamchidan foydalaning.
            </p>
            <div className="home-actions">
              <Link className="primary-btn link-btn" to="/login">
                Kirish (Login)
              </Link>
              <Link className="secondary-btn link-btn" to="/register">
                Ro‘yxatdan o‘tish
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
              <span className="feature-tag">Lug‘at</span>
              <h3>Smart Vocabulary</h3>
              <p>So‘zlarni saqlash, talaffuz tinglash, auto-tarjima va Flashcard mashqlar.</p>
            </div>
            <div className="feature-item">
              <span className="feature-tag">Cheksiz Savollar</span>
              <h3>Resilient AI Chat</h3>
              <p>Xatolarsiz va takrorlanmaydigan, har qanday mavzuda aqlli javoblar.</p>
            </div>
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-brand">
          <div className="brand-mark sm">LM</div>
          <div>
            <strong>LexiMind AI</strong>
            <span>JWT · Vocabulary · AI Chat</span>
          </div>
        </div>

        <nav className="topbar-nav">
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
            Vocabulary
          </button>
          <button
            type="button"
            className={`nav-tab ${activeTab === "profile" ? "active" : ""}`}
            onClick={() => setActiveTab("profile")}
          >
            Profil & Google ID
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
      </header>

      <main className="workspace-main">
        {activeTab === "chat" && (
          <AiChatPanel
            pendingPrompt={pendingPrompt}
            onConsumePendingPrompt={() => setPendingPrompt("")}
          />
        )}
        {activeTab === "vocab" && <VocabularyPanel onAskAiAboutWord={handleAskAiAboutWord} />}
        {activeTab === "profile" && <ProfilePanel user={user} onLogout={logout} />}
      </main>
    </div>
  );
}
