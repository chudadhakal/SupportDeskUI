import { useState, type FormEvent } from "react";
import { authApi } from "../services/api";
import { useToast } from "../context/ToastContext";

export function SettingsPage() {
  const { notify } = useToast();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("New password and confirmation do not match.");
      return;
    }
    setBusy(true);
    try {
      await authApi.changePassword(currentPassword, newPassword);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      notify("Password updated successfully.", "success");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-page">
      <h1>Account Settings</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        Update your password and review session security.
      </p>

      <section className="card pad-lg">
        <h2>Change Password</h2>
        <p className="muted" style={{ marginBottom: 18 }}>
          Passwords must be at least 10 characters and include uppercase, lowercase, a digit, and a symbol.
        </p>

        {error && <div className="alert alert-danger" role="alert" style={{ marginBottom: 16 }}>{error}</div>}

        <form className="form-stack" onSubmit={handleChangePassword}>
          <label>
            Current password
            <input
              type="password"
              required
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </label>
          <label>
            New password
            <input
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              required
              minLength={10}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Updating…" : "Update Password"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
