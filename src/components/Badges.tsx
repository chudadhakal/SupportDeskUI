import { formatStatus } from "../services/api";
import type { TicketPriority, TicketStatus, UserRole } from "../types";

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`badge status-${status}`}>{formatStatus(status)}</span>;
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span className={`priority-pill priority-${priority}`}>
      <span className="priority-dot" />
      {priority}
    </span>
  );
}

export function RoleBadge({ role }: { role: UserRole | string }) {
  return <span className={`role-badge role-${role}`}>{role}</span>;
}

export function Avatar({ name, role }: { name: string; role?: string }) {
  const parts = (name || "?").trim().split(/[\s@._-]+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : (name || "?").slice(0, 2).toUpperCase();

  return <span className={`avatar ${role === "Admin" ? "avatar-admin" : role === "Agent" ? "avatar-agent" : ""}`}>{initials}</span>;
}
