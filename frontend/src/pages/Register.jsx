import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GoogleButton from "../components/GoogleButton";

export default function Register() {
  const { register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      return setError("Parollar bir xil emas");
    }
    if (form.password.length < 6) {
      return setError("Parol kamida 6 ta belgidan iborat bo‘lsin");
    }
    setBusy(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Register amalga oshmadi");
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async (credential) => {
    setError("");
    setBusy(true);
    try {
      await googleLogin(credential);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Google orqali ro‘yxatdan o‘tish amalga oshmadi");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell">
      <section className="auth-card">
        <Link to="/" className="back-link">← Bosh sahifa</Link>
        <div className="brand-mark">LM</div>
        <p className="eyebrow">YANGI HISOB YARATISH</p>
        <h1>Ro‘yxatdan o‘tish</h1>
        <p className="muted">Email yoki Google ID orqali bir zumda hisob yarating.</p>
        <form onSubmit={submit}>
          <label>Ismingiz</label>
          <input
            type="text"
            placeholder="Ismingiz"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
          />
          <label>Email</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
          />
          <label>Parol</label>
          <input
            type="password"
            placeholder="Kamida 6 ta belgi"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            required
            minLength="6"
          />
          <label>Parolni tasdiqlang</label>
          <input
            type="password"
            placeholder="Parolni qayta kiriting"
            value={form.confirmPassword}
            onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            required
          />
          {error && <div className="error-message">{error}</div>}
          <button className="primary-btn" disabled={busy}>
            {busy ? "Kuting..." : "Hisob yaratish"}
          </button>
        </form>
        <div className="separator"><span>YOKI</span></div>
        <GoogleButton onSuccess={handleGoogle} onError={setError} />
        <p className="bottom-text">
          Hisobingiz bormi? <Link to="/login">Kirish</Link>
        </p>
      </section>
    </main>
  );
}
