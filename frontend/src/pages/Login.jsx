import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import GoogleButton from "../components/GoogleButton";

export default function Login() {
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault(); setError(""); setBusy(true);
    try { await login(form); navigate("/"); }
    catch (err) { setError(err.response?.data?.message || "Login amalga oshmadi"); }
    finally { setBusy(false); }
  };
  const handleGoogle = async (credential) => {
    setError(""); setBusy(true);
    try { await googleLogin(credential); navigate("/"); }
    catch (err) { setError(err.response?.data?.message || "Google login amalga oshmadi"); }
    finally { setBusy(false); }
  };

  return (
    <main className="page-shell">
      <section className="auth-card">
        <Link to="/" className="back-link">← Home</Link>
        <div className="brand-mark">SA</div>
        <p className="eyebrow">WELCOME BACK</p>
        <h1>Login</h1>
        <p className="muted">Hisobingizga kirish uchun ma’lumotlarni kiriting.</p>
        <form onSubmit={submit}>
          <label>Email</label>
          <input type="email" placeholder="you@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} required />
          <label>Password</label>
          <input type="password" placeholder="Parolingiz" value={form.password} onChange={e=>setForm({...form,password:e.target.value})} required />
          {error && <div className="error-message">{error}</div>}
          <button className="primary-btn" disabled={busy}>{busy ? "Kuting..." : "Login"}</button>
        </form>
        <div className="separator"><span>OR</span></div>
        <GoogleButton onSuccess={handleGoogle} onError={setError} />
        <p className="bottom-text">Hisobingiz yo‘qmi? <Link to="/register">Register</Link></p>
      </section>
    </main>
  );
}
