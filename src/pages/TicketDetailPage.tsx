import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CheckCircle2,
  History,
  Lock,
  MessageSquare,
  Pencil,
  Send,
  Trash2,
  UserCheck,
} from "lucide-react";
import {
  categoriesApi,
  formatDateTime,
  formatRelativeTime,
  formatStatus,
  ticketsApi,
  usersApi,
} from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { Avatar, PriorityBadge, RoleBadge, StatusBadge } from "../components/Badges";
import { ConfirmDialog } from "../components/ConfirmDialog";
import type {
  AgentOption,
  Category,
  TicketDetail,
  TicketPriority,
  TicketStatus,
} from "../types";

export function TicketDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { notify } = useToast();

  const isAdmin = user?.role === "Admin";
  const isAgent = user?.role === "Agent";
  const isStaff = isAdmin || isAgent;

  const [ticket, setTicket] = useState<TicketDetail | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [staff, setStaff] = useState<AgentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editCategoryId, setEditCategoryId] = useState(0);
  const [editPriority, setEditPriority] = useState<TicketPriority>("Medium");
  const [editStatus, setEditStatus] = useState<TicketStatus>("Open");

  const [activeTab, setActiveTab] = useState<"comments" | "status" | "assignments">("comments");
  const [replyBody, setReplyBody] = useState("");
  const [isInternal, setIsInternal] = useState(false);
  const [statusNote, setStatusNote] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);

  const backTo = isAdmin ? "/admin/tickets" : isAgent ? "/agent/queue" : "/tickets";

  const load = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError("");
    try {
      const data = await ticketsApi.get(id);
      setTicket(data);
      setEditTitle(data.title);
      setEditDesc(data.description);
      setEditCategoryId(data.categoryId);
      setEditPriority(data.priority);
      setEditStatus(data.status);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    categoriesApi.list(false).then(setCategories).catch(() => {});
    if (isStaff) usersApi.agents().then(setStaff).catch(() => {});
  }, [isStaff]);

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!ticket) return;
    setBusy(true);
    try {
      await ticketsApi.update(ticket.id, {
        title: editTitle.trim(),
        description: editDesc.trim(),
        priority: editPriority,
        status: editStatus,
        categoryId: editCategoryId,
      });
      setEditing(false);
      await load();
      notify("Ticket updated.", "success");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(next: TicketStatus) {
    if (!ticket || next === ticket.status) return;
    setBusy(true);
    try {
      const updated = await ticketsApi.updateStatus(
        ticket.id,
        next,
        statusNote.trim() || undefined,
      );
      setTicket(updated);
      setEditStatus(updated.status);
      setStatusNote("");
      notify(`Status changed to ${formatStatus(next)}.`, "success");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function changePriority(next: TicketPriority) {
    if (!ticket || next === ticket.priority) return;
    setBusy(true);
    try {
      const updated = await ticketsApi.updatePriority(ticket.id, next);
      setTicket(updated);
      setEditPriority(updated.priority);
      notify(`Priority changed to ${next}.`, "success");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleClaim() {
    if (!ticket) return;
    setBusy(true);
    try {
      const updated = await ticketsApi.claim(ticket.id);
      setTicket(updated);
      notify("Ticket claimed.", "success");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleAssign(assigneeId: string) {
    if (!ticket) return;
    setBusy(true);
    try {
      const updated = await ticketsApi.assign(ticket.id, assigneeId || null);
      setTicket(updated);
      notify(
        updated.assignedToEmail
          ? `Assigned to ${updated.assignedToName || updated.assignedToEmail}.`
          : "Ticket unassigned.",
        "success",
      );
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleAddComment(e?: FormEvent) {
    e?.preventDefault();
    if (!ticket || !replyBody.trim()) return;
    setBusy(true);
    try {
      await ticketsApi.addComment(ticket.id, replyBody.trim(), isStaff && isInternal);
      setReplyBody("");
      setIsInternal(false);
      await load();
      notify(isStaff && isInternal ? "Internal note added." : "Reply posted.", "success");
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteComment(commentId: number) {
    if (!ticket) return;
    try {
      await ticketsApi.deleteComment(ticket.id, commentId);
      await load();
      notify("Comment removed.");
    } catch (err) {
      notify((err as Error).message, "error");
    }
  }

  async function handleArchiveToggle() {
    if (!ticket) return;
    setBusy(true);
    try {
      if (ticket.archivedAt) {
        await ticketsApi.unarchive(ticket.id);
        notify(`Ticket #${ticket.id} restored.`, "success");
      } else {
        await ticketsApi.archive(ticket.id);
        notify(`Ticket #${ticket.id} archived.`, "success");
      }
      setArchiveOpen(false);
      await load();
    } catch (err) {
      notify((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteTicket() {
    if (!ticket) return;
    setBusy(true);
    try {
      await ticketsApi.remove(ticket.id);
      notify(`Ticket #${ticket.id} deleted.`, "success");
      navigate(backTo);
    } catch (err) {
      notify((err as Error).message, "error");
      setBusy(false);
    }
  }

  if (loading && !ticket) {
    return (
      <div className="empty-state">
        <div className="spinner" />
        <p className="muted">Loading ticket…</p>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="stack-lg">
        <Link to={backTo} className="back-link">
          <ArrowLeft size={16} /> Back to tickets
        </Link>
        <section className="card empty-state">
          <AlertTriangle size={28} className="text-danger" />
          <h3>Ticket unavailable</h3>
          <p className="muted">{error || "You do not have permission to view this ticket."}</p>
          <Link className="btn btn-secondary" to={backTo}>
            Return to list
          </Link>
        </section>
      </div>
    );
  }

  const selectableStatuses: TicketStatus[] = [
    ticket.status,
    ...ticket.allowedNextStatuses.filter((s) => s !== ticket.status),
  ];

  const canDeleteTicket = isAdmin || user?.role === "Customer";

  return (
    <div className="stack-lg">
      <div className="detail-top">
        <Link to={backTo} className="back-link">
          <ArrowLeft size={16} /> Back to tickets
        </Link>
        {ticket.archivedAt && (
          <span className="chip-archived">
            <Archive size={12} /> Archived {formatDateTime(ticket.archivedAt)}
          </span>
        )}
      </div>

      <div className="detail-grid">
        <div className="stack-lg">
          <section className="card pad-lg">
            <div className="badge-row">
              <span className="ticket-id">Ticket #{ticket.id}</span>
              <StatusBadge status={ticket.status} />
              <PriorityBadge priority={ticket.priority} />
              <span className="category-chip">{ticket.categoryName}</span>
            </div>

            {editing ? (
              <form className="form-stack" style={{ marginTop: 16 }} onSubmit={saveEdit}>
                <label>
                  Title
                  <input
                    required
                    minLength={5}
                    maxLength={150}
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                </label>

                <label>
                  Description
                  <textarea
                    required
                    minLength={10}
                    maxLength={2000}
                    rows={6}
                    value={editDesc}
                    onChange={(e) => setEditDesc(e.target.value)}
                  />
                </label>

                <div className="form-grid-3">
                  <label>
                    Category
                    <select
                      value={editCategoryId}
                      onChange={(e) => setEditCategoryId(Number(e.target.value))}
                    >
                      {categories.map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Priority
                    <select
                      value={editPriority}
                      onChange={(e) => setEditPriority(e.target.value as TicketPriority)}
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Critical">Critical</option>
                    </select>
                  </label>
                  <label>
                    Status
                    <select
                      value={editStatus}
                      onChange={(e) => setEditStatus(e.target.value as TicketStatus)}
                    >
                      {selectableStatuses.map((s) => (
                        <option key={s} value={s}>{formatStatus(s)}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="form-actions">
                  <button type="button" className="btn btn-secondary" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={busy}>
                    Save Changes
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="detail-title-row">
                  <div>
                    <h1>{ticket.title}</h1>
                    <p className="muted detail-byline">
                      Reported by <strong>{ticket.createdByName || ticket.createdByEmail}</strong> ({ticket.createdByEmail}) · Created {formatDateTime(ticket.createdAt)}
                    </p>
                  </div>
                  {!ticket.archivedAt && (
                    <button type="button" className="btn btn-secondary btn-sm" onClick={() => setEditing(true)}>
                      <Pencil size={14} /> Edit
                    </button>
                  )}
                </div>
                <div className="detail-description">{ticket.description}</div>
              </>
            )}
          </section>

          <section className="card">
            <div className="tabs-bar" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "comments"}
                className={`tab-btn ${activeTab === "comments" ? "active" : ""}`}
                onClick={() => setActiveTab("comments")}
              >
                <MessageSquare size={15} /> Conversation ({ticket.comments.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "status"}
                className={`tab-btn ${activeTab === "status" ? "active" : ""}`}
                onClick={() => setActiveTab("status")}
              >
                <History size={15} /> Status History ({ticket.statusHistory.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "assignments"}
                className={`tab-btn ${activeTab === "assignments" ? "active" : ""}`}
                onClick={() => setActiveTab("assignments")}
              >
                <UserCheck size={15} /> Assignment History ({ticket.assignmentHistory.length})
              </button>
            </div>

            <div className="pad-lg">
              {activeTab === "comments" && (
                <div className="stack-md">
                  {ticket.comments.length === 0 ? (
                    <div className="empty-inline">
                      No messages yet. Post a reply below to start the conversation.
                    </div>
                  ) : (
                    ticket.comments.map((c) => {
                      const canDelete = isAdmin || (c.authorId === user?.id && (isStaff || !c.isInternal));
                      return (
                        <article
                          key={c.id}
                          className={`comment-card ${c.isInternal ? "internal" : c.authorRole !== "Customer" ? "staff" : ""}`}
                        >
                          <div className="comment-header">
                            <Avatar name={c.authorName || c.authorEmail} role={c.authorRole} />
                            <div>
                              <div className="comment-author-line">
                                <strong>{c.authorName || c.authorEmail}</strong>
                                <RoleBadge role={c.authorRole} />
                                {c.isInternal && (
                                  <span className="internal-chip">
                                    <Lock size={11} /> Internal note
                                  </span>
                                )}
                              </div>
                              <div className="cell-secondary">{c.authorEmail}</div>
                            </div>
                            <span className="comment-time" title={formatDateTime(c.createdAt)}>
                              {formatRelativeTime(c.createdAt)}
                            </span>
                            {canDelete && (
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                aria-label="Delete comment"
                                onClick={() => handleDeleteComment(c.id)}
                              >
                                <Trash2 size={14} />
                              </button>
                            )}
                          </div>
                          <div className="comment-body">{c.body}</div>
                        </article>
                      );
                    })
                  )}

                  {!ticket.archivedAt && (
                    <form className="composer" onSubmit={handleAddComment}>
                      <label>
                        {isStaff && isInternal ? "Internal Note (hidden from customers)" : "Add a reply"}
                        <textarea
                          rows={4}
                          maxLength={2000}
                          className={isStaff && isInternal ? "textarea-internal" : ""}
                          placeholder={
                            isStaff && isInternal
                              ? "Leave a private note for agents and admins…"
                              : "Write your message…"
                          }
                          value={replyBody}
                          onChange={(e) => setReplyBody(e.target.value)}
                        />
                      </label>
                      <div className="composer-bar">
                        {isStaff ? (
                          <label className="inline-check internal-toggle">
                            <input
                              type="checkbox"
                              checked={isInternal}
                              onChange={(e) => setIsInternal(e.target.checked)}
                            />
                            <span>Internal note (staff only)</span>
                          </label>
                        ) : (
                          <span className="muted">Visible to you and support staff</span>
                        )}
                        <button
                          type="submit"
                          className="btn btn-primary"
                          disabled={busy || !replyBody.trim()}
                        >
                          <Send size={15} />
                          <span>{isStaff && isInternal ? "Add Internal Note" : "Post Reply"}</span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}

              {activeTab === "status" && (
                <ul className="timeline">
                  {ticket.statusHistory.map((h) => (
                    <li key={h.id}>
                      <div className="timeline-dot" />
                      <div className="timeline-body">
                        <div className="timeline-line">
                          <StatusBadge status={h.fromStatus} />
                          <span className="muted">→</span>
                          <StatusBadge status={h.toStatus} />
                        </div>
                        {h.note && <p className="timeline-note">{h.note}</p>}
                        <span className="cell-secondary">
                          {h.changedByName || h.changedByEmail} · {formatDateTime(h.changedAt)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "assignments" && (
                ticket.assignmentHistory.length === 0 ? (
                  <div className="empty-inline">No assignment changes recorded yet.</div>
                ) : (
                  <ul className="timeline">
                    {ticket.assignmentHistory.map((h) => (
                      <li key={h.id}>
                        <div className="timeline-dot" />
                        <div className="timeline-body">
                          <div className="timeline-line">
                            <strong>{h.fromAssigneeEmail || "Unassigned"}</strong>
                            <span className="muted">→</span>
                            <strong>{h.toAssigneeEmail || "Unassigned"}</strong>
                          </div>
                          <span className="cell-secondary">
                            Changed by {h.changedByName || h.changedByEmail} · {formatDateTime(h.changedAt)}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )
              )}
            </div>
          </section>
        </div>

        <aside className="stack-md detail-sidebar">
          <section className="card pad-md stack-md">
            <h3>Ticket Controls</h3>

            <label>
              Status
              <select
                value={ticket.status}
                disabled={busy || Boolean(ticket.archivedAt)}
                onChange={(e) => changeStatus(e.target.value as TicketStatus)}
              >
                {selectableStatuses.map((s) => (
                  <option key={s} value={s}>{formatStatus(s)}</option>
                ))}
              </select>
            </label>

            {!ticket.archivedAt && (
              <label>
                Status change note (optional)
                <input
                  maxLength={500}
                  placeholder="Reason for status update…"
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                />
              </label>
            )}

            {!ticket.archivedAt && ticket.allowedNextStatuses.includes("Resolved") && (
              <button
                type="button"
                className="btn btn-success btn-sm"
                disabled={busy}
                onClick={() => changeStatus("Resolved")}
              >
                <CheckCircle2 size={15} /> Mark Resolved
              </button>
            )}

            {!ticket.archivedAt && ticket.status === "Closed" && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                disabled={busy}
                onClick={() => changeStatus("Open")}
              >
                Reopen Ticket
              </button>
            )}

            {isStaff && !ticket.archivedAt && (
              <label>
                Priority
                <select
                  value={ticket.priority}
                  disabled={busy}
                  onChange={(e) => changePriority(e.target.value as TicketPriority)}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </label>
            )}

            <label>
              Assignee
              {isStaff && !ticket.archivedAt ? (
                <select
                  aria-label="Assignee"
                  value={ticket.assignedToId || ""}
                  disabled={busy}
                  onChange={(e) => handleAssign(e.target.value)}
                >
                  <option value="">Unassigned</option>
                  {staff.map((person) => (
                    <option key={person.id} value={person.id}>
                      {person.displayName || person.email} ({person.role})
                    </option>
                  ))}
                </select>
              ) : (
                <input readOnly value={ticket.assignedToEmail || "Unassigned"} />
              )}
            </label>

            {isStaff && !ticket.assignedToId && !ticket.archivedAt && (
              <button type="button" className="btn btn-secondary btn-sm" disabled={busy} onClick={handleClaim}>
                <UserCheck size={15} /> Claim Ticket
              </button>
            )}

            <div className="meta-list">
              <div className="meta-row">
                <span>Created</span>
                <span>{formatDateTime(ticket.createdAt)}</span>
              </div>
              <div className="meta-row">
                <span>Updated</span>
                <span>{formatDateTime(ticket.updatedAt)}</span>
              </div>
              <div className="meta-row">
                <span>Resolved</span>
                <span>{formatDateTime(ticket.resolvedAt)}</span>
              </div>
              <div className="meta-row">
                <span>Closed</span>
                <span>{formatDateTime(ticket.closedAt)}</span>
              </div>
            </div>
          </section>

          {(isAdmin || canDeleteTicket) && (
            <section className="card pad-md stack-sm">
              <h3>Actions</h3>
              {isAdmin && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={busy}
                  onClick={() => setArchiveOpen(true)}
                >
                  {ticket.archivedAt ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  {ticket.archivedAt ? "Restore Ticket" : "Archive Ticket"}
                </button>
              )}
              {canDeleteTicket && !ticket.archivedAt && (
                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  disabled={busy}
                  onClick={() => setDeleteOpen(true)}
                >
                  <Trash2 size={15} /> Delete Ticket
                </button>
              )}
            </section>
          )}
        </aside>
      </div>

      <ConfirmDialog
        open={archiveOpen}
        title={ticket.archivedAt ? "Restore Ticket?" : "Archive Ticket?"}
        message={
          ticket.archivedAt
            ? `Restore ticket #${ticket.id} back into active queues?`
            : `Archive ticket #${ticket.id}? It will be hidden from standard customer and agent views.`
        }
        confirmLabel={ticket.archivedAt ? "Restore" : "Archive"}
        busy={busy}
        onConfirm={handleArchiveToggle}
        onCancel={() => setArchiveOpen(false)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Ticket?"
        message={`Permanently delete ticket #${ticket.id} along with its comments and history? This cannot be undone.`}
        confirmLabel="Delete Permanently"
        danger
        busy={busy}
        onConfirm={handleDeleteTicket}
        onCancel={() => setDeleteOpen(false)}
      />
    </div>
  );
}
