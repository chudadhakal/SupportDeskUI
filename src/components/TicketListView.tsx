import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Lock,
  Plus,
  RefreshCw,
  Inbox,
  Archive,
  X,
} from "lucide-react";
import {
  categoriesApi,
  formatRelativeTime,
  ticketsApi,
  usersApi,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { PriorityBadge, StatusBadge } from "./Badges";
import type { AgentOption, Category, PagedResult, Ticket } from "../types";

export interface TicketListViewProps {
  title: string;
  subtitle: string;
  fixedAssignedTo?: string;
  internalOnly?: boolean;
  allowArchivedToggle?: boolean;
  allowAssignFilter?: boolean;
  showCreateButton?: boolean;
  showAssigneeColumn?: boolean;
  showReporterColumn?: boolean;
  quickClaimAction?: boolean;
  onClaim?: (ticketId: number) => Promise<void>;
  onQuickAssign?: (ticketId: number, assigneeId: string | null) => Promise<void>;
}

const PAGE_SIZE = 15;

export function TicketListView({
  title,
  subtitle,
  fixedAssignedTo,
  internalOnly = false,
  allowArchivedToggle = false,
  allowAssignFilter = false,
  showCreateButton = true,
  showAssigneeColumn = true,
  showReporterColumn = true,
  quickClaimAction = false,
  onClaim,
  onQuickAssign,
}: TicketListViewProps) {
  const { user } = useAuth();
  const isStaff = user?.role === "Agent" || user?.role === "Admin";
  const isAdmin = user?.role === "Admin";

  const [data, setData] = useState<PagedResult<Ticket> | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<AgentOption[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [assignedTo, setAssignedTo] = useState(fixedAssignedTo || "");
  const [includeArchived, setIncludeArchived] = useState(false);
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<number | null>(null);

  useEffect(() => {
    setAssignedTo(fixedAssignedTo || "");
    setPage(1);
  }, [fixedAssignedTo]);

  useEffect(() => {
    categoriesApi.list(false).then(setCategories).catch(() => {});
    if (isStaff && (allowAssignFilter || onQuickAssign)) {
      usersApi.agents().then(setStaff).catch(() => {});
    }
  }, [isStaff, allowAssignFilter, onQuickAssign]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await ticketsApi.list({
        search,
        status,
        priority,
        categoryId,
        assignedTo: fixedAssignedTo || assignedTo || undefined,
        includeArchived: isAdmin && includeArchived,
        internalOnly,
        sort,
        page,
        pageSize: PAGE_SIZE,
      });
      setData(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, status, priority, categoryId, fixedAssignedTo, assignedTo, isAdmin, includeArchived, internalOnly, sort, page]);

  useEffect(() => {
    const timer = window.setTimeout(load, search ? 150 : 0);
    return () => window.clearTimeout(timer);
  }, [load, search]);

  const hasFilters = Boolean(
    search.trim() || status || priority || categoryId || (!fixedAssignedTo && assignedTo) || includeArchived,
  );

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPriority("");
    setCategoryId("");
    if (!fixedAssignedTo) setAssignedTo("");
    setIncludeArchived(false);
    setPage(1);
  }

  async function handleClaim(ticketId: number) {
    if (!onClaim) return;
    setBusyId(ticketId);
    try {
      await onClaim(ticketId);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleQuickAssign(ticketId: number, value: string) {
    if (!onQuickAssign) return;
    setBusyId(ticketId);
    try {
      await onQuickAssign(ticketId, value || null);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>{title}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={load}>
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
          {showCreateButton && (
            <Link className="btn btn-primary" to="/tickets/new">
              <Plus size={16} />
              <span>New Ticket</span>
            </Link>
          )}
        </div>
      </div>

      <section className="card">
        <div className="filters-toolbar">
          <div className="search-input">
            <Search size={16} />
            <input
              type="search"
              aria-label="Search tickets"
              placeholder={isStaff ? "Search title, #ID, description, or email…" : "Search title, #ID, or description…"}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <select
            aria-label="Filter by status"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            <option value="Open">Open</option>
            <option value="InProgress">In Progress</option>
            <option value="Resolved">Resolved</option>
            <option value="Closed">Closed</option>
          </select>

          <select
            aria-label="Filter by priority"
            value={priority}
            onChange={(e) => {
              setPriority(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
            <option value="Critical">Critical</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {allowAssignFilter && isStaff && !fixedAssignedTo && (
            <select
              aria-label="Filter by assignee"
              value={assignedTo}
              onChange={(e) => {
                setAssignedTo(e.target.value);
                setPage(1);
              }}
            >
              <option value="">All assignees</option>
              <option value="unassigned">Unassigned</option>
              <option value="me">Assigned to me</option>
              {isAdmin &&
                staff.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.displayName || person.email}
                  </option>
                ))}
            </select>
          )}

          <select
            aria-label="Sort tickets"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest first</option>
            <option value="updated">Recently updated</option>
            <option value="priority">Highest priority</option>
            <option value="priority_asc">Lowest priority</option>
            <option value="status">Status</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title (A–Z)</option>
          </select>

          {allowArchivedToggle && isAdmin && (
            <label className="inline-check">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={(e) => {
                  setIncludeArchived(e.target.checked);
                  setPage(1);
                }}
              />
              <span>Archived</span>
            </label>
          )}

          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
              <X size={14} />
              Clear
            </button>
          )}
        </div>

        {error ? (
          <div className="empty-state">
            <p className="text-danger">{error}</p>
            <button type="button" className="btn btn-secondary" onClick={load}>
              Retry
            </button>
          </div>
        ) : loading && !data ? (
          <div className="empty-state">
            <div className="spinner" />
            <p className="muted">Loading tickets…</p>
          </div>
        ) : !data || data.items.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">
              <Inbox size={26} />
            </div>
            <h3>{hasFilters ? "No matching tickets" : "No tickets found"}</h3>
            <p className="muted">
              {hasFilters
                ? "Try adjusting your search or clearing filters."
                : "Tickets matching this view will appear here."}
            </p>
            {hasFilters && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ticket</th>
                    <th>Category</th>
                    <th>Priority</th>
                    <th>Status</th>
                    {showReporterColumn && <th>Customer</th>}
                    {showAssigneeColumn && <th>Assignee</th>}
                    <th>Updated</th>
                    {(quickClaimAction || onQuickAssign) && <th>Action</th>}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((t) => (
                    <tr key={t.id} className={t.archivedAt ? "row-archived" : ""}>
                      <td className="ticket-cell">
                        <Link to={`/tickets/${t.id}`} className="ticket-link">
                          <span className="ticket-id">#{t.id}</span>
                          <span className="ticket-title">{t.title}</span>
                          {t.archivedAt && (
                            <span className="chip-archived">
                              <Archive size={11} /> Archived
                            </span>
                          )}
                        </Link>
                        <div className="ticket-submeta">
                          {t.commentCount > 0 && (
                            <span className="submeta-item">
                              <MessageSquare size={12} /> {t.commentCount}
                            </span>
                          )}
                          {isStaff && t.internalNoteCount > 0 && (
                            <span className="submeta-item internal">
                              <Lock size={12} /> {t.internalNoteCount} internal
                            </span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="category-chip">{t.categoryName}</span>
                      </td>
                      <td>
                        <PriorityBadge priority={t.priority} />
                      </td>
                      <td>
                        <StatusBadge status={t.status} />
                      </td>
                      {showReporterColumn && (
                        <td>
                          <div className="cell-primary">{t.createdByName || t.createdByEmail}</div>
                          <div className="cell-secondary">{t.createdByEmail}</div>
                        </td>
                      )}
                      {showAssigneeColumn && (
                        <td>
                          {t.assignedToEmail ? (
                            <>
                              <div className="cell-primary">{t.assignedToName || t.assignedToEmail}</div>
                              <div className="cell-secondary">{t.assignedToEmail}</div>
                            </>
                          ) : (
                            <span className="muted-italic">Unassigned</span>
                          )}
                        </td>
                      )}
                      <td className="nowrap muted">{formatRelativeTime(t.updatedAt)}</td>
                      {(quickClaimAction || onQuickAssign) && (
                        <td className="nowrap">
                          {onQuickAssign ? (
                            <select
                              aria-label={`Assign ticket #${t.id}`}
                              className="compact-select"
                              disabled={busyId === t.id}
                              value={t.assignedToId || ""}
                              onChange={(e) => handleQuickAssign(t.id, e.target.value)}
                            >
                              <option value="">Unassigned</option>
                              {staff.map((person) => (
                                <option key={person.id} value={person.id}>
                                  {person.displayName || person.email}
                                </option>
                              ))}
                            </select>
                          ) : (
                            !t.assignedToId && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={busyId === t.id}
                                onClick={() => handleClaim(t.id)}
                              >
                                {busyId === t.id ? "Claiming…" : "Claim"}
                              </button>
                            )
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {data.totalCount > PAGE_SIZE && (
              <div className="pagination-bar">
                <span className="muted">
                  Showing {(data.page - 1) * data.pageSize + 1}–
                  {Math.min(data.page * data.pageSize, data.totalCount)} of {data.totalCount}
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={data.page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={15} /> Previous
                  </button>
                  <span className="page-indicator">
                    Page {data.page} of {data.totalPages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={data.page >= data.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
