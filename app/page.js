"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useState, useRef, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import members from "@/data/teammembers.json";

function getInitials(name) {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

function getLevelLabel(level) {
  const map = {
    1: "Intern",
    2: "Junior",
    3: "Engineer",
    4: "Senior",
    5: "Staff",
  };
  return map[level] || "Engineer";
}

function parseTable(lines, startIndex) {
  const headerLine = lines[startIndex];
  const separatorLine = lines[startIndex + 1];
  if (!separatorLine || !/^\|[-| ]+\|$/.test(separatorLine.trim())) return null;

  const parseRow = (line) =>
    line
      .split("|")
      .slice(1, -1)
      .map((cell) => cell.trim());

  const headers = parseRow(headerLine);
  const rows = [];
  let i = startIndex + 2;
  while (i < lines.length && lines[i].trim().startsWith("|")) {
    rows.push(parseRow(lines[i]));
    i++;
  }

  return { headers, rows, endIndex: i };
}

function MarkdownTable({ headers, rows }) {
  return (
    <div className="overflow-x-auto mt-2 mb-1 rounded-lg border border-zinc-200">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr className="bg-zinc-200">
            {headers.map((h, i) => (
              <th
                key={i}
                className="px-3 py-2 text-left font-semibold text-zinc-700 whitespace-nowrap border-b border-zinc-300"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} className={ri % 2 === 0 ? "bg-white" : "bg-zinc-50"}>
              {row.map((cell, ci) => (
                <td
                  key={ci}
                  className="px-3 py-2 text-zinc-700 border-b border-zinc-100 align-top"
                >
                  {inlineMarkdown(cell)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function inlineMarkdown(text) {
  const parts = [];
  const regex = /(\*\*(.+?)\*\*|\*(.+?)\*|`(.+?)`)/g;
  let last = 0;
  let match;
  let key = 0;
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[2])
      parts.push(
        <strong key={key++} className="font-semibold">
          {match[2]}
        </strong>,
      );
    else if (match[3])
      parts.push(
        <em key={key++} className="italic text-zinc-500">
          {match[3]}
        </em>,
      );
    else if (match[4])
      parts.push(
        <code
          key={key++}
          className="bg-zinc-200 text-zinc-800 rounded px-1 py-0.5 font-mono"
        >
          {match[4]}
        </code>,
      );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length === 1 && typeof parts[0] === "string" ? parts[0] : parts;
}

function renderMarkdown(text) {
  const lines = text.split("\n");
  const elements = [];
  let key = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim().startsWith("|")) {
      const result = parseTable(lines, i);
      if (result) {
        elements.push(
          <MarkdownTable
            key={key++}
            headers={result.headers}
            rows={result.rows}
          />,
        );
        i = result.endIndex;
        continue;
      }
    }

    if (/^\d+\.\s/.test(line)) {
      elements.push(
        <div key={key++} className="flex gap-2 mt-2">
          <span className="text-zinc-400 shrink-0 text-xs mt-0.5">
            {line.match(/^\d+/)[0]}.
          </span>
          <span>{inlineMarkdown(line.replace(/^\d+\.\s/, ""))}</span>
        </div>,
      );
    } else if (/^[-•]\s/.test(line)) {
      elements.push(
        <div key={key++} className="flex gap-2 mt-1 ml-4">
          <span className="text-zinc-400 shrink-0 text-xs mt-1">•</span>
          <span>{inlineMarkdown(line.replace(/^[-•]\s/, ""))}</span>
        </div>,
      );
    } else if (line.trim() === "") {
      if (elements.length > 0)
        elements.push(<div key={key++} className="h-1" />);
    } else {
      elements.push(
        <p key={key++} className="mt-1 first:mt-0">
          {inlineMarkdown(line)}
        </p>,
      );
    }

    i++;
  }

  return elements;
}

function IdentityPicker({ onSelect }) {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <h1 className="text-2xl font-semibold text-zinc-900 mb-1">
          Ticketing Agent
        </h1>
        <p className="text-sm text-zinc-500 mb-8">Who are you?</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {members.map((member) => (
            <button
              key={member.id}
              onClick={() => onSelect(member)}
              className="flex items-center gap-3 p-3 rounded-lg border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-all text-left"
            >
              <Avatar className="h-8 w-8 shrink-0">
                <AvatarFallback className="text-xs bg-zinc-100 text-zinc-600">
                  {getInitials(member.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-sm font-medium text-zinc-900 truncate">
                  {member.name}
                </p>
                <p className="text-xs text-zinc-400">
                  {getLevelLabel(member.level)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const text = message.parts
    ?.filter((p) => p.type === "text")
    .map((p) => p.text)
    .join("");
  if (!text) return null;

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : "flex-row"}`}>
      <Avatar className="h-7 w-7 shrink-0 mt-0.5">
        <AvatarFallback className="text-xs bg-zinc-100 text-zinc-600">
          {isUser ? "ME" : "AI"}
        </AvatarFallback>
      </Avatar>
      <div
        className={`max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
          isUser ? "bg-zinc-900 text-white" : "bg-zinc-100 text-zinc-800"
        }`}
      >
        {isUser ? text : renderMarkdown(text)}
      </div>
    </div>
  );
}

function ChatInterface({ user, onLogout }) {
  const [input, setInput] = useState("");
  const bottomRef = useRef(null);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest({ messages }) {
          return { body: { userName: user.name, messages } };
        },
      }),
    [user.name],
  );

  const { messages, sendMessage, status } = useChat({ transport });
  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    sendMessage({ text: input });
    setInput("");
  };

  const suggestions = [
    "Show my tickets",
    "Summarize all tickets",
    "Show critical tickets",
    "Auto-assign unassigned tickets",
  ];

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <header className="border-b border-zinc-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="text-xs bg-zinc-900 text-white">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium text-zinc-900">{user.name}</p>
            <p className="text-xs text-zinc-400">{user.title}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="text-xs text-zinc-400 hover:text-zinc-600 transition-colors"
        >
          Switch user
        </button>
      </header>

      <ScrollArea className="flex-1 px-4">
        <div className="max-w-2xl mx-auto py-6 space-y-4">
          {messages.length === 0 && (
            <div className="space-y-6">
              <div>
                <p className="text-lg font-medium text-zinc-900">
                  Hey {user.name.split(" ")[0]}
                </p>
                <p className="text-sm text-zinc-500 mt-1">
                  Ask me anything about your tickets.
                </p>
              </div>
              <Separator />
              <div className="flex flex-wrap gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => sendMessage({ text: s })}
                    className="text-xs px-3 py-1.5 rounded-full border border-zinc-200 text-zinc-600 hover:border-zinc-400 hover:text-zinc-900 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <MessageBubble key={m.id} message={m} />
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <Avatar className="h-7 w-7 shrink-0">
                <AvatarFallback className="text-xs bg-zinc-100 text-zinc-600">
                  AI
                </AvatarFallback>
              </Avatar>
              <div className="bg-zinc-100 rounded-xl px-4 py-2.5">
                <span className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:0ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:150ms]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-zinc-400 animate-bounce [animation-delay:300ms]" />
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-zinc-200 px-4 py-3">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about tickets..."
            className="flex-1 bg-zinc-50 border-zinc-200 text-sm"
            disabled={isLoading}
          />
          <Button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="bg-zinc-900 hover:bg-zinc-700 text-white text-sm px-4"
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function Home() {
  const [user, setUser] = useState(null);
  if (!user) return <IdentityPicker onSelect={setUser} />;
  return <ChatInterface user={user} onLogout={() => setUser(null)} />;
}
