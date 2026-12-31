// @vitest-environment jsdom
import { test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor, cleanup } from "@testing-library/react";
import App from "./App";

afterEach(() => {
  cleanup();
  sessionStorage.clear();
  window.history.pushState({}, "", "/");
  vi.restoreAllMocks();
});

const sampleTicket = {
  id: 42,
  title: "PDF export fails on invoices",
  description: "Clicking download PDF produces an empty file.",
  status: "Open",
  priority: "High",
  categoryId: 1,
  categoryName: "Billing",
  createdById: "cust-1",
  createdByEmail: "alice@example.com",
  createdByName: "Alice Rivera",
  assignedToId: null,
  assignedToEmail: null,
  assignedToName: null,
  commentCount: 0,
  internalNoteCount: 0,
  createdAt: "2026-12-20T10:00:00Z",
  updatedAt: "2026-12-20T10:00:00Z",
  resolvedAt: null,
  closedAt: null,
  archivedAt: null,
};

const sampleDashboard = {
  total: 1,
  open: 1,
  inProgress: 0,
  resolved: 0,
  closed: 0,
  criticalOpen: 0,
  unassigned: 1,
  assignedToMe: 0,
  archived: 0,
  averageResolutionHours: 0,
  byStatus: [{ name: "Open", count: 1 }],
  byPriority: [{ name: "High", count: 1 }],
  byCategory: [{ name: "Billing", count: 1 }],
  trends: [{ date: "Dec 20", created: 1, resolved: 0 }],
  agentWorkload: [],
};

test("customer signs in and navigates from dashboard to my tickets and ticket detail", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || "GET";

      if (url.endsWith("/api/auth/login") && method === "POST") {
        return Response.json({
          token: "jwt-cust",
          expiresAt: "2026-12-30T00:00:00Z",
          user: {
            id: "cust-1",
            email: "alice@example.com",
            displayName: "Alice Rivera",
            role: "Customer",
            isActive: true,
            createdAt: "2026-12-01T00:00:00Z",
            lastLoginAt: "2026-12-28T00:00:00Z",
          },
        });
      }
      if (url.includes("/api/dashboard/summary")) {
        return Response.json(sampleDashboard);
      }
      if (url.includes("/api/categories")) {
        return Response.json([{ id: 1, name: "Billing", description: "Invoices", isActive: true, ticketCount: 1, createdAt: "", updatedAt: "" }]);
      }
      if (url.includes("/api/tickets/42") && method === "GET") {
        return Response.json({
          ...sampleTicket,
          allowedNextStatuses: ["InProgress", "Resolved", "Closed"],
          comments: [],
          statusHistory: [{ id: 1, fromStatus: "Open", toStatus: "Open", changedByEmail: "alice@example.com", changedByName: "Alice Rivera", note: "Ticket created.", changedAt: "2026-12-20T10:00:00Z" }],
          assignmentHistory: [],
        });
      }
      if (url.includes("/api/tickets")) {
        return Response.json({ items: [sampleTicket], totalCount: 1, page: 1, pageSize: 15, totalPages: 1 });
      }
      throw new Error(`Unexpected fetch: ${method} ${url}`);
    }),
  );

  render(<App />);
  fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "alice@example.com" } });
  fireEvent.change(screen.getByLabelText("Password"), { target: { value: "Example!123" } });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  await screen.findByText("Customer Dashboard");
  fireEvent.click(screen.getByRole("link", { name: "My Tickets" }));
  await screen.findByText(sampleTicket.title);

  fireEvent.click(screen.getByText(sampleTicket.title));
  await screen.findByText("Ticket #42");
  expect(screen.queryByLabelText(/Internal note/i)).toBeNull();
});

test("customer is blocked from admin routes and redirected to unauthorized page", async () => {
  sessionStorage.setItem(
    "supportdesk_auth",
    JSON.stringify({
      token: "jwt-cust",
      expiresAt: "2026-12-30T00:00:00Z",
      user: {
        id: "cust-1",
        email: "alice@example.com",
        displayName: "Alice Rivera",
        role: "Customer",
        isActive: true,
        createdAt: "2026-12-01T00:00:00Z",
        lastLoginAt: "2026-12-28T00:00:00Z",
      },
    }),
  );

  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).endsWith("/api/auth/me")) {
        return Response.json({
          id: "cust-1",
          email: "alice@example.com",
          displayName: "Alice Rivera",
          role: "Customer",
          isActive: true,
          createdAt: "2026-12-01T00:00:00Z",
          lastLoginAt: "2026-12-28T00:00:00Z",
        });
      }
      throw new Error(`Unexpected fetch: ${String(input)}`);
    }),
  );

  window.history.pushState({}, "", "/admin/users");
  render(<App />);
  await screen.findByText("Access Denied");
});

test("admin can update a user's role from user management page", async () => {
  sessionStorage.setItem(
    "supportdesk_auth",
    JSON.stringify({
      token: "jwt-admin",
      expiresAt: "2026-12-30T00:00:00Z",
      user: {
        id: "admin-1",
        email: "admin@example.com",
        displayName: "Admin User",
        role: "Admin",
        isActive: true,
        createdAt: "2026-12-01T00:00:00Z",
        lastLoginAt: "2026-12-28T00:00:00Z",
      },
    }),
  );

  let promoted = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method || "GET";
      if (url.endsWith("/api/auth/me")) {
        return Response.json({
          id: "admin-1",
          email: "admin@example.com",
          displayName: "Admin User",
          role: "Admin",
          isActive: true,
          createdAt: "2026-12-01T00:00:00Z",
          lastLoginAt: "2026-12-28T00:00:00Z",
        });
      }
      if (url.endsWith("/api/users/u-2/role") && method === "PATCH") {
        promoted = true;
        return Response.json({
          id: "u-2",
          email: "bob@example.com",
          displayName: "Bob",
          role: "Agent",
          isActive: true,
          createdTickets: 0,
          assignedTickets: 0,
          createdAt: "2026-12-01T00:00:00Z",
          lastLoginAt: null,
        });
      }
      if (url.includes("/api/users")) {
        return Response.json([
          {
            id: "u-2",
            email: "bob@example.com",
            displayName: "Bob",
            role: promoted ? "Agent" : "Customer",
            isActive: true,
            createdTickets: 0,
            assignedTickets: 0,
            createdAt: "2026-12-01T00:00:00Z",
            lastLoginAt: null,
          },
        ]);
      }
      throw new Error(`Unexpected fetch: ${method} ${url}`);
    }),
  );

  window.history.pushState({}, "", "/admin/users");
  render(<App />);

  const roleSelect = await screen.findByLabelText("Role for bob@example.com");
  fireEvent.change(roleSelect, { target: { value: "Agent" } });

  await waitFor(() => expect(promoted).toBe(true));
});
