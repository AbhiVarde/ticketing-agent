import { tool } from "ai";
import { z } from "zod";
import store from "@/lib/store";
import { matchTicket, matchAllTickets } from "@/lib/matching";

export const tools = {
  get_tickets: tool({
    description:
      "Get tickets. Filter by status, priority, or assignee name. Leave filters empty to get all tickets.",
    inputSchema: z.object({
      status: z
        .enum(["not_started", "in_progress", "resolved"])
        .optional()
        .describe("Filter by status"),
      priority: z
        .enum(["critical", "high", "medium", "low"])
        .optional()
        .describe("Filter by priority"),
      assignee: z
        .string()
        .optional()
        .describe("Filter by assignee name e.g. 'Kwame Wang'"),
    }),
    execute: async ({ status, priority, assignee }) => {
      let tickets = store.getTickets();

      if (status) tickets = tickets.filter((t) => t.status === status);
      if (priority) tickets = tickets.filter((t) => t.priority === priority);
      if (assignee) {
        const members = store.getMembers();
        const member = members.find(
          (m) => m.name.toLowerCase() === assignee.toLowerCase(),
        );
        if (member) {
          tickets = tickets.filter((t) => t.assigneeId === member.id);
        } else {
          return { success: false, error: `Member "${assignee}" not found` };
        }
      }

      return {
        success: true,
        count: tickets.length,
        tickets: tickets.slice(0, 20).map((t) => {
          const members = store.getMembers();
          const assigneeMember = members.find((m) => m.id === t.assigneeId);
          return {
            id: t.id,
            subject: t.subject,
            priority: t.priority,
            status: t.status,
            category: t.category,
            assignee: assigneeMember?.name || "Unassigned",
          };
        }),
      };
    },
  }),

  assign_ticket: tool({
    description:
      "Assign a ticket to a team member by ticket ID and member name. Omit memberName to auto-assign using the matching algorithm.",
    inputSchema: z.object({
      ticketId: z.string().describe("The ticket ID e.g. TICK-10001"),
      memberName: z
        .string()
        .optional()
        .describe(
          "Full name of the member to assign to. If omitted, auto-assigns.",
        ),
    }),
    execute: async ({ ticketId, memberName }) => {
      if (memberName) {
        return store.assignTicket(ticketId, memberName);
      }

      const ticket = store.getTicketById(ticketId);
      if (!ticket)
        return { success: false, error: `Ticket ${ticketId} not found` };

      const members = store.getMembers();
      const match = matchTicket(ticket, members);
      if (!match)
        return {
          success: false,
          error: "No available member found for this ticket",
        };

      return store.assignTicket(ticketId, match.name);
    },
  }),

  auto_assign_all: tool({
    description:
      "Automatically assign all unassigned tickets to team members using the matching algorithm. Returns a summary of assignments made.",
    inputSchema: z.object({}),
    execute: async () => {
      const tickets = store.getTickets().filter((t) => !t.assigneeId);
      const members = store.getMembers();

      if (tickets.length === 0) {
        return {
          success: true,
          message: "All tickets are already assigned.",
          assigned: 0,
        };
      }

      const results = matchAllTickets(tickets, members);
      let assigned = 0;
      const assignments = [];

      for (const { ticket, member } of results) {
        if (member) {
          store.assignTicket(ticket.id, member.name);
          assigned++;
          assignments.push({
            ticketId: ticket.id,
            subject: ticket.subject,
            assignedTo: member.name,
          });
        }
      }

      return {
        success: true,
        assigned,
        unassigned: tickets.length - assigned,
        assignments: assignments.slice(0, 10), 
      };
    },
  }),

  move_ticket: tool({
    description:
      "Move a ticket to a different status: not_started, in_progress, or resolved.",
    inputSchema: z.object({
      ticketId: z.string().describe("The ticket ID"),
      status: z
        .enum(["not_started", "in_progress", "resolved"])
        .describe("The new status"),
    }),
    execute: async ({ ticketId, status }) => {
      return store.moveTicket(ticketId, status);
    },
  }),

  resolve_ticket: tool({
    description: "Mark a ticket as resolved.",
    inputSchema: z.object({
      ticketId: z.string().describe("The ticket ID to resolve"),
    }),
    execute: async ({ ticketId }) => {
      return store.resolveTicket(ticketId);
    },
  }),

  get_summary: tool({
    description:
      "Get a high-level summary of tickets — total count, status breakdown, priority breakdown. Optionally filter by a specific team member.",
    inputSchema: z.object({
      memberName: z
        .string()
        .optional()
        .describe("Filter summary to a specific member e.g. 'Kwame Wang'"),
    }),
    execute: async ({ memberName }) => {
      const summary = store.getSummary(memberName || null);
      return { success: true, ...summary };
    },
  }),

  clean_ticket_title: tool({
    description:
      "Return the original messy ticket title so the agent can rewrite it as a short, actionable developer title. E.g. 'video conference is lagging!!' → 'Video Conference Lags'.",
    inputSchema: z.object({
      ticketId: z
        .string()
        .optional()
        .describe("Ticket ID to look up and clean the title for"),
      rawTitle: z
        .string()
        .optional()
        .describe("Raw title string to clean without updating any ticket"),
    }),
    execute: async ({ ticketId, rawTitle }) => {
      if (ticketId) {
        const ticket = store.getTicketById(ticketId);
        if (!ticket)
          return { success: false, error: `Ticket ${ticketId} not found` };
        return { success: true, ticketId, originalTitle: ticket.subject };
      }
      if (rawTitle) {
        return { success: true, originalTitle: rawTitle };
      }
      return { success: false, error: "Provide either ticketId or rawTitle" };
    },
  }),
};
