"use client";

import { useEffect, useRef, useState } from "react";
import { marked } from "marked";
import {
  Bot,
  Eye,
  EyeOff,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
  User,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, cn } from "@/components/ui";

interface Msg {
  id: number | string;
  role: "user" | "assistant";
  content: string;
  meta?: {
    mode?: string;
    intent?: string;
    provider?: string;
    citations?: string[];
    latencyMs?: number;
  } | null;
}

const SUGGESTIONS = [
  "What should I do this week?",
  "What's actually blocking me?",
  "Which project should I build first?",
  "How long until I'm interview ready?",
  "Should I switch to data analytics?",
  "Why is my readiness score so low?",
  "How do I fix my resume?",
  "What will I earn in this role?",
];

function render(md: string): string {
  return marked.parse(md, { async: false, breaks: true }) as string;
}

export default function MentorPage() {
  const { state } = useApp();
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [grounding, setGrounding] = useState("");
  const [showGrounding, setShowGrounding] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/mentor", { cache: "no-store" });
      const json = await res.json();
      setMessages(json.messages ?? []);
      setGrounding(json.grounding ?? "");
    })();
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function send(text?: string) {
    const q = (text ?? input).trim();
    if (!q || sending) return;
    setInput("");
    setSending(true);
    setMessages((prev) => [...prev, { id: `tmp-${Date.now()}`, role: "user", content: q }]);
    try {
      const res = await fetch("/api/mentor", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q }),
      });
      const json = await res.json();
      if (json.reply) {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            content: json.reply.text,
            meta: {
              mode: json.reply.mode,
              intent: json.reply.intent,
              provider: json.reply.provider,
              citations: json.reply.citations,
              latencyMs: json.reply.latencyMs,
            },
          },
        ]);
      }
    } finally {
      setSending(false);
    }
  }

  async function clear() {
    await fetch("/api/mentor", { method: "DELETE" });
    setMessages([]);
  }

  return (
    <div className="mx-auto flex h-[calc(100vh-7.5rem)] max-w-4xl flex-col gap-3">
      {/* header */}
      <Card className="flex items-center gap-3 p-4">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-volt-500 to-aqua-500">
          <Bot className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[14px] font-semibold text-white">Career mentor</div>
          <div className="truncate text-[11.5px] text-mist-500">
            {state?.engine.llm
              ? `Grounded in your profile · rewritten by ${state.engine.provider}`
              : "Grounded in your profile · deterministic engine (no API key configured)"}
          </div>
        </div>
        <button
          onClick={() => setShowGrounding((v) => !v)}
          className="btn btn-ghost !px-2.5 !py-2 !text-[11.5px]"
          title="Show the exact context the mentor is given"
        >
          {showGrounding ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          <span className="hidden sm:inline">Grounding</span>
        </button>
        <button onClick={() => void clear()} className="btn btn-ghost !px-2.5 !py-2" title="Clear chat">
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </Card>

      {showGrounding && (
        <Card className="max-h-64 overflow-auto p-4">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-volt-300">
            Exact grounding block — the mentor cannot claim anything outside this
          </div>
          <pre className="whitespace-pre-wrap font-mono text-[10.5px] leading-relaxed text-mist-400">
            {grounding}
          </pre>
        </Card>
      )}

      {/* messages */}
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Sparkles className="h-7 w-7 text-volt-400" />
              <h3 className="mt-3 text-[15px] font-semibold text-white">
                Ask about your plan, not about careers in general
              </h3>
              <p className="mt-1.5 max-w-md text-[13px] leading-relaxed text-mist-400">
                Every answer is built from your actual readiness score, gap list, roadmap and this
                week&apos;s tasks. If the data doesn&apos;t support an answer, it says so.
              </p>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={cn("flex gap-3", m.role === "user" && "flex-row-reverse")}>
              <div
                className={cn(
                  "grid h-7 w-7 shrink-0 place-items-center rounded-lg",
                  m.role === "user"
                    ? "border border-ink-600 bg-ink-800"
                    : "bg-gradient-to-br from-volt-500 to-aqua-500",
                )}
              >
                {m.role === "user" ? (
                  <User className="h-3.5 w-3.5 text-mist-300" />
                ) : (
                  <Bot className="h-3.5 w-3.5 text-white" />
                )}
              </div>
              <div className={cn("max-w-[82%] min-w-0", m.role === "user" && "flex flex-col items-end")}>
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3",
                    m.role === "user"
                      ? "bg-volt-500/15 text-[13.5px] text-mist-100"
                      : "border border-ink-600 bg-ink-850",
                  )}
                >
                  {m.role === "user" ? (
                    m.content
                  ) : (
                    <div className="prose-tj" dangerouslySetInnerHTML={{ __html: render(m.content) }} />
                  )}
                </div>
                {m.meta && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                    <Badge tone={m.meta.mode === "llm" ? "aqua" : "volt"}>
                      {m.meta.mode === "llm" ? m.meta.provider : "grounded-engine"}
                    </Badge>
                    {m.meta.intent && <Badge tone="neutral">intent: {m.meta.intent}</Badge>}
                    {m.meta.latencyMs !== undefined && (
                      <span className="font-mono text-[10px] text-mist-600">{m.meta.latencyMs}ms</span>
                    )}
                    {m.meta.citations?.slice(0, 2).map((c) => (
                      <span key={c} className="font-mono text-[10px] text-mist-600">
                        · {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex gap-3">
              <div className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-volt-500 to-aqua-500">
                <Bot className="h-3.5 w-3.5 text-white" />
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-ink-600 bg-ink-850 px-4 py-3 text-[13px] text-mist-400">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Reading your profile…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* suggestions */}
        {messages.length < 3 && (
          <div className="flex flex-wrap gap-1.5 border-t border-ink-700 px-4 py-3">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => void send(s)}
                disabled={sending}
                className="chip transition-colors hover:border-volt-500/50 hover:text-white"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* composer */}
        <div className="flex items-end gap-2 border-t border-ink-700 p-3">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            rows={1}
            placeholder="Ask about your gaps, your plan, a role, or an interview…"
            className="input max-h-32 min-h-[42px] resize-none"
          />
          <button onClick={() => void send()} disabled={sending || !input.trim()} className="btn btn-primary !px-3.5 !py-2.5">
            {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
          </button>
        </div>
      </Card>
    </div>
  );
}
