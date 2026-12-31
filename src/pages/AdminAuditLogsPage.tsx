import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import { auditApi, formatDateTime } from "../services/api";
import type { AuditLog, PagedResult } from "../types";

export function AdminAuditLogsPage() {
  const [data, setData] = useState<PagedResult<AuditLog> | null>(null);
  const [search, setSearch] = useState("");
  const [entityType, setEntityType] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await auditApi.list({ search, entityType, page, pageSize: 25 }));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, entityType, page]);

  useEffect(() => {
    const t = window.setTimeout(load, search ? 150 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>Audit History</h1>
          <p className="muted">Immutable record of authentication, ticket, category, and user administration events.</p>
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
              placeholder="Search actor, action, entity ID, or details…"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            value={entityType}
            onChange={(e) => {
              setEntityType(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All entities</option>
            <option value="Ticket">Ticket</option>
            <option value="User">User</option>
            <option value="Category">Category</option>
            <option value="System">System</option>
          </select>
        </div>

        {error ? (
          <div className="empty-state">
            <p className="text-danger">{error}</p>
          </div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Timestamp</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Entity</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.items.map((log) => (
                    <tr key={log.id}>
                      <td className="nowrap muted">{formatDateTime(log.createdAt)}</td>
                      <td>{log.actorEmail || "system"}</td>
                      <td><span className="category-chip">{log.action}</span></td>
                      <td className="nowrap">{log.entityType} #{log.entityId}</td>
                      <td>{log.details}</td>
                    </tr>
                  ))}
                  {data && data.items.length === 0 && (
                    <tr>
                      <td colSpan={5} className="empty-table">No audit logs found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {data && data.totalPages > 1 && (
              <div className="pagination-bar">
                <span className="muted">
                  Page {data.page} of {data.totalPages} ({data.totalCount} events)
                </span>
                <div className="pagination-buttons">
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={15} /> Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={page >= data.totalPages}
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
