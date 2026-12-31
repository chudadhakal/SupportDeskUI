import { useState, type ReactNode } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Ticket,
  PlusCircle,
  UserCheck,
  Inbox,
  StickyNote,
  BarChart3,
  Users,
  Tags,
  ShieldCheck,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  Headphones,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Avatar, RoleBadge } from "../components/Badges";

interface NavItem {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (!user) return <>{children}</>;

  const customerNav: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/tickets", label: "My Tickets", icon: Ticket, end: true },
    { to: "/tickets/new", label: "Create Ticket", icon: PlusCircle },
    { to: "/profile", label: "Profile", icon: User },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  const agentNav: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/agent/assigned", label: "Assigned Tickets", icon: UserCheck },
    { to: "/agent/queue", label: "Ticket Queue", icon: Inbox },
    { to: "/agent/notes", label: "Internal Notes", icon: StickyNote },
    { to: "/agent/workload", label: "Workload", icon: BarChart3 },
    { to: "/tickets/new", label: "Create Ticket", icon: PlusCircle },
    { to: "/profile", label: "Profile", icon: User },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  const adminNav: NavItem[] = [
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { to: "/admin/tickets", label: "All Tickets", icon: Ticket },
    { to: "/admin/assign", label: "Ticket Assignment", icon: UserCheck },
    { to: "/admin/users", label: "User Management", icon: Users },
    { to: "/admin/categories", label: "Categories", icon: Tags },
    { to: "/admin/audit-logs", label: "Audit History", icon: ShieldCheck },
    { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    { to: "/tickets/new", label: "Create Ticket", icon: PlusCircle },
    { to: "/profile", label: "Profile", icon: User },
    { to: "/settings", label: "Settings", icon: Settings },
  ];

  const navItems =
    user.role === "Admin"
      ? adminNav
      : user.role === "Agent"
        ? agentNav
        : customerNav;

  async function handleSignOut() {
    await signOut();
    navigate("/login");
  }

  return (
    <div className="shell">
      {sidebarOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-mark">
            <Headphones size={20} />
          </span>
          <div>
            <strong>SupportDesk</strong>
            <span>{user.role} Workspace</span>
          </div>
          <button
            type="button"
            className="sidebar-close"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Primary">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <Avatar name={user.displayName || user.email} role={user.role} />
            <div className="sidebar-user-info">
              <span className="sidebar-user-name">{user.displayName || user.email}</span>
              <span className="sidebar-user-email">{user.email}</span>
            </div>
          </div>
          <button type="button" className="sidebar-signout" onClick={handleSignOut}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Open navigation"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu size={20} />
          </button>

          <div className="topbar-spacer" />

          <div className="topbar-user">
            <RoleBadge role={user.role} />
            <span className="topbar-email">{user.email}</span>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={handleSignOut}
              aria-label="Sign out"
            >
              <LogOut size={16} />
              <span className="hide-mobile">Sign out</span>
            </button>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
