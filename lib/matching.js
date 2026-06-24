// Minimum level required per priority
const PRIORITY_LEVEL = {
  critical: 4,
  high: 3,
  medium: 2,
  low: 1,
};

// Availability score
const AVAILABILITY_SCORE = {
  available: 1.0,
  on_call: 0.7,
  limited: 0.3,
  pto: 0,
};

function skillScore(member, ticket) {
  const category = (ticket.category || "").toLowerCase().trim();
  const tags = (ticket.tags || []).map((t) => t.toLowerCase().trim());
  const targets = [...new Set([category, ...tags])].filter(Boolean);

  if (targets.length === 0) return 0.5;

  let best = 0;

  for (const target of targets) {
    if (member.specialties.includes(target)) {
      best = Math.max(best, 1.0);
    } else if (member.secondary_skills.includes(target)) {
      best = Math.max(best, 0.5);
    }
  }

  return best;
}

function levelScore(member, ticket) {
  const required = PRIORITY_LEVEL[ticket.priority] || 1;

  // Too junior for the ticket — penalize hard
  if (member.level < required) return 0;

  // Ideal match or one level above
  if (member.level === required || member.level === required + 1) return 1.0;

  // Overqualified — slight penalty (don't waste seniors on low tickets)
  return 0.6;
}

function workloadScore(member) {
  if (member.max_concurrent_tickets === 0) return 0;
  const available = member.max_concurrent_tickets - member.current_open_tickets;
  if (available <= 0) return 0;
  return available / member.max_concurrent_tickets;
}

function availabilityScore(member) {
  return AVAILABILITY_SCORE[member.availability] ?? 0;
}

export function matchTicket(ticket, members) {
  const scored = members
    .map((member) => {
      const avail = availabilityScore(member);

      // Hard block — on PTO or no capacity
      if (avail === 0) return null;
      if (member.current_open_tickets >= member.max_concurrent_tickets)
        return null;

      const level = levelScore(member, ticket);

      // Hard block — too junior
      if (level === 0) return null;

      const skill = skillScore(member, ticket);
      const workload = workloadScore(member);

      const score = skill * 0.4 + level * 0.3 + workload * 0.2 + avail * 0.1;

      return { member, score };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score);

  return scored.length > 0 ? scored[0].member : null;
}

export function matchAllTickets(tickets, members) {
  // Clone workload so we don't mutate real store
  const memberLoad = Object.fromEntries(
    members.map((m) => [m.id, m.current_open_tickets]),
  );

  const results = [];

  // Sort tickets — critical first, then high, medium, low
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sorted = [...tickets].sort(
    (a, b) =>
      (priorityOrder[a.priority] ?? 3) - (priorityOrder[b.priority] ?? 3),
  );

  for (const ticket of sorted) {
    if (ticket.assigneeId) {
      results.push({
        ticket,
        member: members.find((m) => m.id === ticket.assigneeId) || null,
      });
      continue;
    }

    const eligible = members
      .map((m) => ({ ...m, current_open_tickets: memberLoad[m.id] }))
      .filter((m) => availabilityScore(m) > 0)
      .filter((m) => memberLoad[m.id] < m.max_concurrent_tickets);

    const match = matchTicket(ticket, eligible);

    if (match) {
      memberLoad[match.id] += 1;
      results.push({ ticket, member: match });
    } else {
      results.push({ ticket, member: null });
    }
  }

  return results;
}
