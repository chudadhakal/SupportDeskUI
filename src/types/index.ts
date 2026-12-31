export type UserRole = "Customer" | "Agent" | "Admin";
export type TicketStatus = "Open" | "InProgress" | "Resolved" | "Closed";
export type TicketPriority = "Low" | "Medium" | "High" | "Critical";

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthResponse {
  token: string;
  expiresAt: string;
  user: UserProfile;
}

export interface Category {
  id: number;
  name: string;
  description: string;
  isActive: boolean;
  ticketCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Ticket {
  id: number;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  categoryId: number;
  categoryName: string;
  createdById: string;
  createdByEmail: string;
  createdByName: string;
  assignedToId: string | null;
  assignedToEmail: string | null;
  assignedToName: string | null;
  commentCount: number;
  internalNoteCount: number;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  closedAt: string | null;
  archivedAt: string | null;
}

export interface TicketComment {
  id: number;
  ticketId: number;
  authorId: string;
  authorEmail: string;
  authorName: string;
  authorRole: UserRole | string;
  body: string;
  isInternal: boolean;
  createdAt: string;
  updatedAt: string | null;
}

export interface TicketStatusHistory {
  id: number;
  fromStatus: TicketStatus;
  toStatus: TicketStatus;
  changedByEmail: string;
  changedByName: string;
  note: string | null;
  changedAt: string;
}

export interface TicketAssignmentHistory {
  id: number;
  changedByEmail: string;
  changedByName: string;
  fromAssigneeEmail: string | null;
  toAssigneeEmail: string | null;
  changedAt: string;
}

export interface TicketDetail extends Ticket {
  allowedNextStatuses: TicketStatus[];
  comments: TicketComment[];
  statusHistory: TicketStatusHistory[];
  assignmentHistory: TicketAssignmentHistory[];
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface LabelCount {
  name: string;
  count: number;
}

export interface DailyTrendPoint {
  date: string;
  created: number;
  resolved: number;
}

export interface AgentWorkload {
  agentId: string;
  email: string;
  displayName: string;
  openCount: number;
  inProgressCount: number;
  resolvedCount: number;
  closedCount: number;
  totalAssigned: number;
}

export interface DashboardSummary {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
  closed: number;
  criticalOpen: number;
  unassigned: number;
  assignedToMe: number;
  archived: number;
  averageResolutionHours: number;
  byStatus: LabelCount[];
  byPriority: LabelCount[];
  byCategory: LabelCount[];
  trends: DailyTrendPoint[];
  agentWorkload: AgentWorkload[];
}

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  createdTickets: number;
  assignedTickets: number;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AgentOption {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
}

export interface AuditLog {
  id: number;
  actorId: string | null;
  actorEmail: string;
  action: string;
  entityType: string;
  entityId: string;
  details: string;
  createdAt: string;
}

export interface TicketFilters {
  search?: string;
  status?: string;
  priority?: string;
  categoryId?: string;
  assignedTo?: string;
  includeArchived?: boolean;
  internalOnly?: boolean;
  sort?: string;
  page?: number;
  pageSize?: number;
}
