import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AppLayout } from "./layouts/AppLayout";
import { LoginPage } from "./pages/LoginPage";
import { RegisterPage } from "./pages/RegisterPage";
import { DashboardPage } from "./pages/DashboardPage";
import { CreateTicketPage } from "./pages/CreateTicketPage";
import { TicketDetailPage } from "./pages/TicketDetailPage";
import {
  AdminAllTicketsPage,
  AdminAssignmentPage,
  AgentAssignedPage,
  AgentInternalNotesPage,
  AgentQueuePage,
  MyTicketsPage,
} from "./pages/TicketWorkspacePages";
import { AdminUsersPage } from "./pages/AdminUsersPage";
import { AdminCategoriesPage } from "./pages/AdminCategoriesPage";
import { AdminAuditLogsPage } from "./pages/AdminAuditLogsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { SettingsPage } from "./pages/SettingsPage";
import { NotFoundPage, UnauthorizedPage } from "./pages/StatusPages";

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Navigate to={user ? "/dashboard" : "/login"} replace />;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppLayout><DashboardPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Shared / Customer ticket routes */}
      <Route
        path="/tickets"
        element={
          <ProtectedRoute>
            <AppLayout><MyTicketsPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tickets/new"
        element={
          <ProtectedRoute>
            <AppLayout><CreateTicketPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/tickets/:id"
        element={
          <ProtectedRoute>
            <AppLayout><TicketDetailPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Agent routes */}
      <Route
        path="/agent/assigned"
        element={
          <ProtectedRoute roles={["Agent", "Admin"]}>
            <AppLayout><AgentAssignedPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/queue"
        element={
          <ProtectedRoute roles={["Agent", "Admin"]}>
            <AppLayout><AgentQueuePage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/notes"
        element={
          <ProtectedRoute roles={["Agent", "Admin"]}>
            <AppLayout><AgentInternalNotesPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent/workload"
        element={
          <ProtectedRoute roles={["Agent", "Admin"]}>
            <AppLayout><DashboardPage analyticsMode /></AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Admin routes */}
      <Route
        path="/admin/tickets"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><AdminAllTicketsPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/assign"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><AdminAssignmentPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><AdminUsersPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/categories"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><AdminCategoriesPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/audit-logs"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><AdminAuditLogsPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/analytics"
        element={
          <ProtectedRoute roles={["Admin"]}>
            <AppLayout><DashboardPage analyticsMode /></AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Account routes */}
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppLayout><ProfilePage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <ProtectedRoute>
            <AppLayout><SettingsPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/unauthorized"
        element={
          <ProtectedRoute>
            <AppLayout><UnauthorizedPage /></AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={
          <ProtectedRoute>
            <AppLayout><NotFoundPage /></AppLayout>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
