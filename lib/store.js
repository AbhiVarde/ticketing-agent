import rawTickets from "@/data/data.json";
import rawMembers from "@/data/teammembers.json";

function normalizeStatus(status) {
  if (!status) return "not_started";
  const s = status.toLowerCase().trim();
  if (["open", "new", "reopened"].includes(s)) return "not_started";
  if (["in_progress", "pending", "waiting_on_customer"].includes(s))
    return "in_progress";
  if (["resolved", "closed", "done"].includes(s)) return "resolved";
  return "not_started";
}

function normalizePriority(p) {
  if (!p) return "medium";
  const s = p.toLowerCase().trim();
  if (["p1", "critical", "blocker", "urgent!!!", "urgent", "asap"].includes(s))
    return "critical";
  if (["p2", "high"].includes(s)) return "high";
  if (["p3", "medium", "normal"].includes(s)) return "medium";
  if (["p4", "low", "whenever"].includes(s)) return "low";
  return "medium";
}

function createStore() {
  const tickets = rawTickets.map((t) => ({
    id: t.ticket_id,
    subject: (t.subject || "").trim(),
    description: t.description || "",
    priority: normalizePriority(t.self_reported_priority),
    status: normalizeStatus(t.status),
    category: t.category || t.product_area || "general",
    tags: [...new Set((t.tags || []).map((x) => x.toLowerCase().trim()))],
    assigneeId: t.assignee_id || null,
    reporterName: t.reporter_name || "Unknown",
    reporterEmail: t.reporter_email || null,
    customerTier: (t.customer_tier || "free").toLowerCase().trim(),
    environment: t.environment || null,
    createdAt: t.created_at,
    channel: t.channel || null,
  }));

  const members = rawMembers;

  return {
    getTickets: () => tickets,
    getMembers: () => members,

    getTicketById: (id) => tickets.find((t) => t.id === id) || null,

    getTicketsByMember: (name) =>
      tickets.filter(
        (t) =>
          t.assigneeId &&
          members.find((m) => m.id === t.assigneeId)?.name.toLowerCase() ===
            name.toLowerCase(),
      ),

    getMemberByName: (name) =>
      members.find((m) => m.name.toLowerCase() === name.toLowerCase()) || null,

    assignTicket: (ticketId, memberName) => {
      const ticket = tickets.find((t) => t.id === ticketId);
      if (!ticket)
        return { success: false, error: `Ticket ${ticketId} not found` };
      const member = members.find(
        (m) => m.name.toLowerCase() === memberName.toLowerCase(),
      );
      if (!member)
        return { success: false, error: `Member "${memberName}" not found` };
      ticket.assigneeId = member.id;
      member.current_open_tickets += 1;
      return { success: true, ticket, member };
    },

    moveTicket: (ticketId, status) => {
      const valid = ["not_started", "in_progress", "resolved"];
      if (!valid.includes(status))
        return {
          success: false,
          error: `Invalid status. Use: ${valid.join(", ")}`,
        };
      const ticket = tickets.find((t) => t.id === ticketId);
      if (!ticket)
        return { success: false, error: `Ticket ${ticketId} not found` };
      ticket.status = status;
      return { success: true, ticket };
    },

    resolveTicket: (ticketId) => {
      const ticket = tickets.find((t) => t.id === ticketId);
      if (!ticket)
        return { success: false, error: `Ticket ${ticketId} not found` };
      ticket.status = "resolved";
      if (ticket.assigneeId) {
        const member = members.find((m) => m.id === ticket.assigneeId);
        if (member && member.current_open_tickets > 0)
          member.current_open_tickets -= 1;
      }
      return { success: true, ticket };
    },

    getSummary: (memberName) => {
      const scope = memberName
        ? tickets.filter((t) => {
            const m = members.find((m) => m.id === t.assigneeId);
            return m?.name.toLowerCase() === memberName.toLowerCase();
          })
        : tickets;

      return {
        total: scope.length,
        not_started: scope.filter((t) => t.status === "not_started").length,
        in_progress: scope.filter((t) => t.status === "in_progress").length,
        resolved: scope.filter((t) => t.status === "resolved").length,
        by_priority: {
          critical: scope.filter((t) => t.priority === "critical").length,
          high: scope.filter((t) => t.priority === "high").length,
          medium: scope.filter((t) => t.priority === "medium").length,
          low: scope.filter((t) => t.priority === "low").length,
        },
      };
    },
  };
}

const store = createStore();
export default store;
