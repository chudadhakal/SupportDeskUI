import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Headphones, ShieldCheck } from "lucide-react";
import { authApi } from "../services/api";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const checks = [
    { label: "10+ characters", ok: password.length >= 10 },
    { label: "Uppercase", ok: /[A-Z]/.test(password) },
    { label: "Lowercase", ok: /[a-z]/.test(password) },
    { label: "Number", ok: /\d/.test(password) },
    { label: "Symbol", ok: /[^A-Za-z0-9]/.test(password) },
  ];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const auth = await authApi.register({
        displayName: displayName.trim(),
        email: email.trim(),
        password,
      });
      setSession(auth);
      navigate("/dashboard");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="auth-card">
        <aside className="auth-panel">
          <div className="auth-brand">
            <span className="brand-mark"><Headphones size={22} /></span>
            <span>SupportDesk</span>
          </div>
          <h1>Create your customer account.</h1>
          <p className="auth-lead">
            Submit support tickets, follow every status update, and communicate directly with our support team.
          </p>
          <ul className="auth-points">
            <li><CheckCircle2 size={16} /> Your tickets remain private to you and assigned staff</li>
            <li><ShieldCheck size={16} /> Public registration always creates a Customer account</li>
          </ul>
        </aside>

        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Create account</h2>
          <p className="muted">Sign up to start submitting support requests.</p>

          {error && (
            <div className="alert alert-danger" role="alert">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

          <label>
            Full name
            <input
              type="text"
              required
              minLength={2}
              maxLength={100}
              placeholder="Alex Rivera"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>

          <label>
            Email address
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <label>
            Password
            <div className="password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                className="icon-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <div className="rule-list" aria-label="Password requirements">
            {checks.map((c) => (
              <span key={c.label} className={`rule-chip ${c.ok ? "ok" : ""}`}>
                {c.label}
              </span>
            ))}
          </div>

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </button>

          <p className="auth-footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
