import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle2, Eye, EyeOff, Headphones, Lock, ShieldCheck } from "lucide-react";
import { authApi } from "../services/api";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { setSession } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const auth = await authApi.login({ email: email.trim(), password });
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
          <h1>Customer support, organized end to end.</h1>
          <p className="auth-lead">
            Submit requests, collaborate with support agents, manage assignments, and track live ticket analytics from one workspace.
          </p>
          <ul className="auth-points">
            <li><CheckCircle2 size={16} /> Role-based Customer, Agent, and Admin workspaces</li>
            <li><Lock size={16} /> Private internal notes separated from customer replies</li>
            <li><ShieldCheck size={16} /> Full status, assignment, and system audit history</li>
          </ul>
        </aside>

        <form className="auth-form" onSubmit={handleSubmit}>
          <h2>Sign in</h2>
          <p className="muted">Enter your account credentials to continue.</p>

          {error && (
            <div className="alert alert-danger" role="alert">
              <AlertTriangle size={16} />
              <span>{error}</span>
            </div>
          )}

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
                autoComplete="current-password"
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

          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>

          <p className="auth-footer">
            Need a customer account? <Link to="/register">Create one</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
