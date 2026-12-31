import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  Archive,
  CheckCircle2,
  Clock,
  Inbox,
  Layers,
  Plus,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dashboardApi } from "../services/api";
import { useAuth } from "../context/AuthContext";
import type { DashboardSummary } from "../types";

const STATUS_COLORS = ["#2563eb", "#d97706", "#059669", "#64748b"];
const PRIORITY_COLORS = ["#64748b", "#2563eb", "#d97706", "#dc2626"];

export function DashboardPage({ analyticsMode = false }: { analyticsMode?: boolean }) {
  const { user } = useAuth();
  const [days, setDays] = useState(14);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await dashboardApi.summary(days);
      setSummary(result);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => {
    load();
  }, [load]);

  const isAdmin = user?.role === "Admin";
  const isAgent = user?.role === "Agent";
  const ticketsPath = isAdmin ? "/admin/tickets" : isAgent ? "/agent/queue" : "/tickets";

  const heading = analyticsMode
    ? "Analytics & Reporting"
    : isAdmin
      ? "Administrator Dashboard"
      : isAgent
        ? "Agent Dashboard"
        : "Customer Dashboard";

  const subtitle = analyticsMode
    ? "Live SQL Server metrics, resolution performance, trends, and staff workload."
    : isAdmin
      ? "System-wide ticket metrics, workload distribution, and operational health."
      : isAgent
        ? "Track your assigned queue, open unassigned requests, and resolution pace."
        : "Overview of your submitted support requests and their current status.";

  return (
    <div className="stack-lg">
      <div className="page-header">
        <div>
          <h1>{heading}</h1>
          <p className="muted">{subtitle}</p>
        </div>
        <div className="header-actions">
          <select
            aria-label="Trend window"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
            <option value={90}>Last 90 days</option>
          </select>
          <button type="button" className="btn btn-secondary" onClick={load}>
            <RefreshCw size={16} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
          <Link className="btn btn-primary" to="/tickets/new">
            <Plus size={16} />
            <span>New Ticket</span>
          </Link>
        </div>
      </div>

      {error ? (
        <section className="card empty-state">
          <p className="text-danger">{error}</p>
          <button type="button" className="btn btn-secondary" onClick={load}>
            Retry
          </button>
        </section>
      ) : loading && !summary ? (
        <section className="card empty-state">
          <div className="spinner" />
          <p className="muted">Loading dashboard metrics…</p>
        </section>
      ) : summary ? (
        <>
          <div className="kpi-grid">
            <Link to={ticketsPath} className="kpi-card">
              <div className="kpi-top">
                <span>Total Tickets</span>
                <Layers size={18} className="kpi-icon blue" />
              </div>
              <strong>{summary.total}</strong>
              <span className="kpi-note">Active records</span>
            </Link>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Open</span>
                <Inbox size={18} className="kpi-icon blue" />
              </div>
              <strong>{summary.open}</strong>
              <span className="kpi-note">Awaiting action</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>In Progress</span>
                <Clock size={18} className="kpi-icon amber" />
              </div>
              <strong>{summary.inProgress}</strong>
              <span className="kpi-note">Actively worked</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Resolved</span>
                <CheckCircle2 size={18} className="kpi-icon green" />
              </div>
              <strong>{summary.resolved}</strong>
              <span className="kpi-note">Closed: {summary.closed}</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Critical Active</span>
                <AlertTriangle size={18} className="kpi-icon red" />
              </div>
              <strong>{summary.criticalOpen}</strong>
              <span className="kpi-note">Open or in progress</span>
            </div>

            <div className="kpi-card">
              <div className="kpi-top">
                <span>Avg Resolution</span>
                <Clock size={18} className="kpi-icon slate" />
              </div>
              <strong>{summary.averageResolutionHours}h</strong>
              <span className="kpi-note">
                {isAdmin
                  ? `Archived: ${summary.archived}`
                  : isAgent
                    ? `Assigned to me: ${summary.assignedToMe}`
                    : `Unassigned: ${summary.unassigned}`}
              </span>
            </div>

            {(isAgent || isAdmin) && (
              <>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Unassigned</span>
                    <Inbox size={18} className="kpi-icon amber" />
                  </div>
                  <strong>{summary.unassigned}</strong>
                  <span className="kpi-note">Available in queue</span>
                </div>
                <div className="kpi-card">
                  <div className="kpi-top">
                    <span>Assigned to Me</span>
                    <UserCheck size={18} className="kpi-icon blue" />
                  </div>
                  <strong>{summary.assignedToMe}</strong>
                  <span className="kpi-note">
                    {isAdmin ? `Archived: ${summary.archived}` : "Current workload"}
                  </span>
                </div>
              </>
            )}
          </div>

          <div className="charts-grid">
            <section className="card chart-card span-2">
              <div className="card-head">
                <h2>Ticket Creation &amp; Resolution Trend</h2>
                <span className="muted">Last {days} days (UTC)</span>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={summary.trends}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 12, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="created" name="Created" stroke="#2563eb" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#059669" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card chart-card">
              <div className="card-head">
                <h2>Tickets by Status</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={summary.byStatus}
                      dataKey="count"
                      nameKey="name"
                      innerRadius={55}
                      outerRadius={88}
                      paddingAngle={2}
                    >
                      {summary.byStatus.map((entry, idx) => (
                        <Cell key={entry.name} fill={STATUS_COLORS[idx % STATUS_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card chart-card">
              <div className="card-head">
                <h2>Tickets by Priority</h2>
              </div>
              <div className="chart-box">
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={summary.byPriority}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#64748b" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Tickets" radius={[6, 6, 0, 0]}>
                      {summary.byPriority.map((entry, idx) => (
                        <Cell key={entry.name} fill={PRIORITY_COLORS[idx % PRIORITY_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="card chart-card span-2">
              <div className="card-head">
                <h2>Tickets by Category</h2>
              </div>
              {summary.byCategory.length === 0 ? (
                <p className="muted pad-lg">No ticket category data yet.</p>
              ) : (
                <div className="chart-box">
                  <ResponsiveContainer width="100%" height={250}>
                    <BarChart data={summary.byCategory} layout="vertical" margin={{ left: 24 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                      <YAxis type="category" dataKey="name" width={120} tick={{ fontSize: 12, fill: "#334155" }} />
                      <Tooltip />
                      <Bar dataKey="count" name="Tickets" fill="#1e3a8a" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </section>
          </div>

          {(isAdmin || isAgent) && summary.agentWorkload.length > 0 && (
            <section className="card">
              <div className="card-head pad-card">
                <h2>{isAdmin ? "Agent Workload" : "My Workload"}</h2>
                {isAdmin && (
                  <span className="muted">
                    <Archive size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    {summary.archived} archived
                  </span>
                )}
              </div>
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Staff Member</th>
                      <th>Open</th>
                      <th>In Progress</th>
                      <th>Resolved</th>
                      <th>Closed</th>
                      <th>Total Assigned</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.agentWorkload.map((w) => (
                      <tr key={w.agentId}>
                        <td>
                          <div className="cell-primary">{w.displayName || w.email}</div>
                          <div className="cell-secondary">{w.email}</div>
                        </td>
                        <td>{w.openCount}</td>
                        <td>{w.inProgressCount}</td>
                        <td>{w.resolvedCount}</td>
                        <td>{w.closedCount}</td>
                        <td><strong>{w.totalAssigned}</strong></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      ) : null}
    </div>
  );
}
