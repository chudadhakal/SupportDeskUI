import { TicketListView } from "../components/TicketListView";
import { ticketsApi } from "../services/api";
import { useToast } from "../context/ToastContext";

export function MyTicketsPage() {
  return (
    <TicketListView
      title="My Tickets"
      subtitle="View, search, and track all of your submitted support requests."
      showReporterColumn={false}
    />
  );
}

export function AgentAssignedPage() {
  return (
    <TicketListView
      title="Assigned Tickets"
      subtitle="Tickets currently assigned to you for investigation and resolution."
      fixedAssignedTo="me"
    />
  );
}

export function AgentQueuePage() {
  const { notify } = useToast();
  return (
    <TicketListView
      title="Ticket Queue"
      subtitle="View your assigned tickets and claim unassigned requests waiting for support."
      allowAssignFilter
      quickClaimAction
      onClaim={async (id) => {
        try {
          await ticketsApi.claim(id);
          notify(`Claimed ticket #${id}.`, "success");
        } catch (err) {
          notify((err as Error).message, "error");
        }
      }}
    />
  );
}

export function AgentInternalNotesPage() {
  return (
    <TicketListView
      title="Internal Notes"
      subtitle="Tickets containing private staff notes visible only to agents and administrators."
      internalOnly
      allowAssignFilter
    />
  );
}

export function AdminAllTicketsPage() {
  return (
    <TicketListView
      title="All Tickets"
      subtitle="Complete visibility across active and archived tickets in SupportDesk."
      allowArchivedToggle
      allowAssignFilter
    />
  );
}

export function AdminAssignmentPage() {
  const { notify } = useToast();
  return (
    <TicketListView
      title="Ticket Assignment"
      subtitle="Assign or reassign tickets directly to active agents and administrators."
      allowAssignFilter
      onQuickAssign={async (id, assigneeId) => {
        try {
          await ticketsApi.assign(id, assigneeId);
          notify(
            assigneeId ? `Updated assignment for ticket #${id}.` : `Unassigned ticket #${id}.`,
            "success",
          );
        } catch (err) {
          notify((err as Error).message, "error");
        }
      }}
    />
  );
}
