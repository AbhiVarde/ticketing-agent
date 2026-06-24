# ticketing-agent

AI-powered ticketing management system with an agentic chat interface.

## stack

- Next.js 16 (App Router)
- Vercel AI SDK 6
- Groq (qwen/qwen3.6-27b)
- shadcn/ui + Tailwind CSS v4

## features

- identity picker to log in as any team member
- agentic chatbot with 6 tools: assign, resolve, move, filter, summarize, clean titles
- weighted ticket matching algorithm (skill + level + workload + availability)
- in-memory ticket store with normalized messy real-world data

## setup

```bash
npm install
```

Add your Groq API key to `.env.local`:

```
GROQ_API_KEY=your_key_here
```

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## tools

| tool                 | description                          |
| -------------------- | ------------------------------------ |
| `get_tickets`        | filter by status, priority, assignee |
| `assign_ticket`      | manual or auto-assign via algorithm  |
| `move_ticket`        | change ticket status                 |
| `resolve_ticket`     | mark ticket resolved                 |
| `get_summary`        | high-level counts and breakdowns     |
| `clean_ticket_title` | normalize messy customer titles      |
