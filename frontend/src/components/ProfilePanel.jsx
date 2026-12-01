import { useState } from "react";

export default function ProfilePanel({ user, onLogout }) {
  const [copied, setCopied] = useState(false);

  const copyId = async (val) => {
    if (!val) return;
    try {
      await navigator.clipboard.writeText(val);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="profile-panel">
      <div className="profile-hero-card">
        <div className="profile-identity">
          {user.avatar ? (
            <img src={user.avatar} alt={user.name} className="avatar-img" referrerPolicy="no-referrer" />
          ) : (
            <div className="avatar large">{user.name?.charAt(0)?.toUpperCase()}</div>
          )}
          <div>
            <h2>{user.name}</h2>
            <p className="muted-sm">{user.email}</p>
            <span className="status-pill">
              {user.authProvider === "google" ? "Google OAuth + JWT" : "Email & Parol (JWT)"}
            </span>
          </div>
        </div>

        <div className="profile-details-grid">
          <div className="detail-item">
            <span>Foydalanuvchi ID (MongoDB)</span>
            <code>{user.id}</code>
          </div>

          <div className="detail-item">
            <span>Google ID (sub)</span>
            <div className="copy-row">
              <code>{user.googleId || "Google hisobi ulanmagan"}</code>
              {user.googleId && (
                <button
                  type="button"
                  className="mini-pill"
                  onClick={() => copyId(user.googleId)}
                >
                  {copied ? "Nusxalandi" : "Nusxalash"}
                </button>
              )}
            </div>
          </div>

          <div className="detail-item">
            <span>Kirish usuli</span>
            <strong>{user.authProvider === "google" ? "Google orqali" : "Mahalliy parol"}</strong>
          </div>

          <div className="detail-item">
            <span>JWT Sessiya holati</span>
            <strong className="text-green">Faol (Access + Refresh Token)</strong>
          </div>
        </div>

        <div className="profile-actions">
          <button type="button" className="secondary-btn compact-btn" onClick={onLogout}>
            Tizimdan chiqish (Logout)
          </button>
        </div>
      </div>
    </div>
  );
}
