import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { formatDateTime, usersApi } from "../services/api";
import { useToast } from "../context/ToastContext";
import { ConfirmDialog } from "../components/ConfirmDialog";
import type { AdminUser } from "../types";

export function AdminUsersPage() {
  const { notify } = useToast();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<AdminUser | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await usersApi.list({ search, role: roleFilter });
      setUsers(list);
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, notify]);

  useEffect(() => {
    const t = window.setTimeout(load, search ? 150 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  async function handleRoleChange(userId: string, role: string) {
    setBusyId(userId);
    try {
      await usersApi.updateRole(userId, role);
      notify(`Role updated to ${role}.`, "success");
      await load();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function confirmToggleActive() {
    if (!toggleTarget) return;
    setBusyId(toggleTarget.id);
    try {
      await usersApi.setActive(toggleTarget.id, !toggleTarget.isActive);
      notify(
        toggleTarget.isActive
          ? `Deactivated ${toggleTarget.email}.`
          : `Activated ${toggleTarget.email}.`,
        "success",
      );
      setToggleTarget(null);
      await load();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>User Management</h1>
          <p className="muted">
            Manage roles and account activation. The last active administrator is protected from demotion or deactivation.
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={load}>
          <RefreshCw size={16} className={loading ? "spin" : ""} /> Refresh
        </button>
      </div>

      <section className="card">
        <div className="filters-toolbar">
          <div className="search-input">
            <Search size={16} />
            <input
              type="search"
              placeholder="Search name or email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
            <option value="">All roles</option>
            <option value="Customer">Customer</option>
            <option value="Agent">Agent</option>
            <option value="Admin">Admin</option>
          </select>
        </div>

        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Role</th>
                <th>Status</th>
                <th>Created</th>
                <th>Assigned</th>
                <th>Last Login</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-primary">{u.displayName || u.email}</div>
                    <div className="cell-secondary">{u.email}</div>
                  </td>
                  <td>
                    <select
                      aria-label={`Role for ${u.email}`}
                      className="compact-select"
                      disabled={busyId === u.id}
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                    >
                      <option value="Customer">Customer</option>
                      <option value="Agent">Agent</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </td>
                  <td>
                    <span className={`badge ${u.isActive ? "status-Resolved" : "status-Closed"}`}>
                      {u.isActive ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td>{u.createdTickets}</td>
                  <td>{u.assignedTickets}</td>
                  <td className="nowrap muted">{formatDateTime(u.lastLoginAt)}</td>
                  <td>
                    <button
                      type="button"
                      className={`btn btn-sm ${u.isActive ? "btn-danger-outline" : "btn-secondary"}`}
                      disabled={busyId === u.id}
                      onClick={() => setToggleTarget(u)}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
              {users.length === 0 && !loading && (
                <tr>
                  <td colSpan={7} className="empty-table">No matching users found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={toggleTarget?.isActive ? "Deactivate Account?" : "Activate Account?"}
        message={
          toggleTarget?.isActive
            ? `${toggleTarget.email} will immediately lose access and cannot sign in until reactivated.`
            : `Allow ${toggleTarget?.email} to sign in again?`
        }
        confirmLabel={toggleTarget?.isActive ? "Deactivate" : "Activate"}
        danger={Boolean(toggleTarget?.isActive)}
        busy={Boolean(toggleTarget && busyId === toggleTarget.id)}
        onConfirm={confirmToggleActive}
        onCancel={() => setToggleTarget(null)}
      />
    </div>
  );
}
