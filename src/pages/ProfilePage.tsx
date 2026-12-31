import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { authApi, formatDateTime } from "../services/api";
import { Avatar, RoleBadge } from "../components/Badges";

export function ProfilePage() {
  const { user, updateUser } = useAuth();
  const { notify } = useToast();
  const [displayName, setDisplayName] = useState(user?.displayName || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!user) return null;

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const updated = await authApi.updateProfile(displayName.trim());
      updateUser(updated);
      notify("Profile updated.", "success");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="form-page">
      <h1>Profile</h1>
      <p className="muted" style={{ marginBottom: 20 }}>
        Manage your personal account details.
      </p>

      <section className="card pad-lg stack-lg">
        <div className="profile-banner">
          <Avatar name={user.displayName || user.email} role={user.role} />
          <div>
            <h2>{user.displayName || user.email}</h2>
            <p className="muted">{user.email}</p>
          </div>
          <RoleBadge role={user.role} />
        </div>

        {error && <div className="alert alert-danger" role="alert">{error}</div>}

        <form className="form-stack" onSubmit={handleSave}>
          <label>
            Display name
            <input
              required
              minLength={2}
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
            />
          </label>
          <label>
            Email address
            <input readOnly value={user.email} />
          </label>
          <div className="meta-list">
            <div className="meta-row">
              <span>Account status</span>
              <span>{user.isActive ? "Active" : "Inactive"}</span>
            </div>
            <div className="meta-row">
              <span>Member since</span>
              <span>{formatDateTime(user.createdAt)}</span>
            </div>
            <div className="meta-row">
              <span>Last sign-in</span>
              <span>{formatDateTime(user.lastLoginAt)}</span>
            </div>
          </div>
          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={busy}>
              {busy ? "Saving…" : "Save Profile"}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
