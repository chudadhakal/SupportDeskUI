import type {
  AdminUser,
  AgentOption,
  AuditLog,
  AuthResponse,
  Category,
  DashboardSummary,
  PagedResult,
  Ticket,
  TicketComment,
  TicketDetail,
  TicketFilters,
  TicketPriority,
  TicketStatus,
  UserProfile,
} from "../types";

const STORAGE_KEY = "supportdesk_auth";

export interface StoredAuth {
  token: string;
  expiresAt: string;
  user: UserProfile;
}

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAuth;
    if (!parsed?.token || !parsed?.user) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveStoredAuth(auth: StoredAuth | null) {
  if (auth) sessionStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
  else sessionStorage.removeItem(STORAGE_KEY);
}

export function formatStatus(status: string) {
  return status === "InProgress" ? "In Progress" : status;
}

export function formatRelativeTime(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return `${days}d ago`;
  return d.toLocaleDateString();
}

export function formatDateTime(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function send(path: string, method = "GET", body?: unknown): Promise<Response> {
  const auth = getStoredAuth();
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (auth?.token) headers.Authorization = `Bearer ${auth.token}`;

  const response = await fetch(`/api/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (response.status === 401 && auth && !path.startsWith("auth/login")) {
    saveStoredAuth(null);
    window.dispatchEvent(new Event("supportdesk:unauthorized"));
    throw new ApiError("Your session has expired. Please sign in again.", 401);
  }

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    const validationErrors = data.errors
      ? Object.values(data.errors).flat().join(" ")
      : "";
    const message =
      data.message ||
      validationErrors ||
      data.title ||
      `Request failed (${response.status}).`;
    throw new ApiError(message, response.status);
  }

  return response;
}

async function json<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const res = await send(path, method, body);
  return (await res.json()) as T;
}

// Auth
export const authApi = {
  register: (payload: { email: string; password: string; displayName: string }) =>
    json<AuthResponse>("auth/register", "POST", payload),
  login: (payload: { email: string; password: string }) =>
    json<AuthResponse>("auth/login", "POST", payload),
  me: () => json<UserProfile>("auth/me"),
  updateProfile: (displayName: string) =>
    json<UserProfile>("auth/profile", "PUT", { displayName }),
  changePassword: (currentPassword: string, newPassword: string) =>
    json<{ message: string }>("auth/change-password", "POST", {
      currentPassword,
      newPassword,
    }),
  logout: () => send("auth/logout", "POST"),
};

// Tickets
export const ticketsApi = {
  list: (filters: TicketFilters = {}) => {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (filters.status) params.set("status", filters.status);
    if (filters.priority) params.set("priority", filters.priority);
    if (filters.categoryId) params.set("categoryId", filters.categoryId);
    if (filters.assignedTo) params.set("assignedTo", filters.assignedTo);
    if (filters.includeArchived) params.set("includeArchived", "true");
    if (filters.internalOnly) params.set("internalOnly", "true");
    if (filters.sort) params.set("sort", filters.sort);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
    const qs = params.toString();
    return json<PagedResult<Ticket>>(qs ? `tickets?${qs}` : "tickets");
  },
  get: (id: number | string) => json<TicketDetail>(`tickets/${id}`),
  create: (payload: {
    title: string;
    description: string;
    priority: TicketPriority;
    categoryId: number;
  }) => json<Ticket>("tickets", "POST", payload),
  update: (
    id: number | string,
    payload: {
      title: string;
      description: string;
      priority: TicketPriority;
      status: TicketStatus;
      categoryId: number;
    },
  ) => send(`tickets/${id}`, "PUT", payload),
  updateStatus: (id: number | string, status: TicketStatus, note?: string) =>
    json<TicketDetail>(`tickets/${id}/status`, "PATCH", { status, note }),
  updatePriority: (id: number | string, priority: TicketPriority) =>
    json<TicketDetail>(`tickets/${id}/priority`, "PATCH", { priority }),
  claim: (id: number | string) => json<TicketDetail>(`tickets/${id}/claim`, "POST"),
  assign: (id: number | string, assignedToId: string | null) =>
    json<TicketDetail>(`tickets/${id}/assign`, "PATCH", { assignedToId }),
  archive: (id: number | string) => send(`tickets/${id}/archive`, "POST"),
  unarchive: (id: number | string) => send(`tickets/${id}/unarchive`, "POST"),
  remove: (id: number | string) => send(`tickets/${id}`, "DELETE"),
  addComment: (id: number | string, body: string, isInternal = false) =>
    json<TicketComment>(`tickets/${id}/comments`, "POST", { body, isInternal }),
  deleteComment: (ticketId: number | string, commentId: number) =>
    send(`tickets/${ticketId}/comments/${commentId}`, "DELETE"),
};

// Categories
export const categoriesApi = {
  list: (includeInactive = false) =>
    json<Category[]>(includeInactive ? "categories?includeInactive=true" : "categories"),
  create: (payload: { name: string; description: string }) =>
    json<Category>("categories", "POST", payload),
  update: (id: number, payload: { name: string; description: string }) =>
    json<Category>(`categories/${id}`, "PUT", payload),
  setActive: (id: number, isActive: boolean) =>
    json<Category>(`categories/${id}/active`, "PATCH", { isActive }),
};

// Users & Staff
export const usersApi = {
  agents: () => json<AgentOption[]>("users/agents"),
  list: (filters: { search?: string; role?: string; isActive?: string } = {}) => {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (filters.role) params.set("role", filters.role);
    if (filters.isActive) params.set("isActive", filters.isActive);
    const qs = params.toString();
    return json<AdminUser[]>(qs ? `users?${qs}` : "users");
  },
  updateRole: (id: string, role: string) =>
    json<AdminUser>(`users/${id}/role`, "PATCH", { role }),
  setActive: (id: string, isActive: boolean) =>
    json<AdminUser>(`users/${id}/active`, "PATCH", { isActive }),
};

// Dashboard & Analytics
export const dashboardApi = {
  summary: (days = 14) => json<DashboardSummary>(`dashboard/summary?days=${days}`),
};

// Audit logs
export const auditApi = {
  list: (filters: { search?: string; entityType?: string; page?: number; pageSize?: number } = {}) => {
    const params = new URLSearchParams();
    if (filters.search?.trim()) params.set("search", filters.search.trim());
    if (filters.entityType) params.set("entityType", filters.entityType);
    if (filters.page) params.set("page", String(filters.page));
    if (filters.pageSize) params.set("pageSize", String(filters.pageSize));
    const qs = params.toString();
    return json<PagedResult<AuditLog>>(qs ? `audit-logs?${qs}` : "audit-logs");
  },
};
