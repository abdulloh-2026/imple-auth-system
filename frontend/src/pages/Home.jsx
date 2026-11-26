import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Home() {
  const { user, logout } = useAuth();

  return (
    <main className="page-shell">
      <section className="home-card">
        <div className="brand-mark">SA</div>
        <p className="eyebrow">SIMPLE AUTHENTICATION</p>
        {user ? (
          <>
            <h1>Welcome, {user.name}!</h1>
            <p className="muted">Siz tizimga muvaffaqiyatli kirdingiz.</p>
            <div className="profile-box">
              <div className="avatar">{user.name?.charAt(0)?.toUpperCase()}</div>
              <div><strong>{user.name}</strong><span>{user.email}</span></div>
            </div>
            <button className="primary-btn" onClick={logout}>Log out</button>
          </>
        ) : (
          <>
            <h1>Welcome</h1>
            <p className="muted">Davom etish uchun hisobingizga kiring yoki ro‘yxatdan o‘ting.</p>
            <div className="home-actions">
              <Link className="primary-btn link-btn" to="/login">Login</Link>
              <Link className="secondary-btn link-btn" to="/register">Register</Link>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
