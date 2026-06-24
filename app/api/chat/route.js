import { createGroq } from "@ai-sdk/groq";
import { streamText, convertToModelMessages, stepCountIs } from "ai";
import { tools } from "@/lib/tools";

const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });

export async function POST(req) {
  const body = await req.json();
  const { userName, messages } = body;

  const modelMessages = await convertToModelMessages(messages ?? [], { tools });

  const result = streamText({
    model: groq("qwen/qwen3.6-27b", { reasoningEffort: "none" }),
    system: `You are a ticketing assistant. Current user: ${userName ?? "unknown"}. Use tools to answer every request. For "my tickets" use get_tickets with assignee "${userName}". Be concise.`,
    messages: modelMessages,
    tools,
    stopWhen: stepCountIs(10),
  });

  return result.toUIMessageStreamResponse();
}
