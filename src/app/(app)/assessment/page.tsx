"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  BrainCircuit,
  Check,
  ChevronRight,
  Loader2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, SectionTitle, cn } from "@/components/ui";
import type { AssessmentAnswer } from "@/lib/types";

interface Item {
  id: string;
  skillId: string;
  skillName: string;
  stem: string;
  options: string[];
  difficulty: number;
}

interface Diagnostics {
  info: number;
  theta: number;
  se: number;
  index: number;
  total: number;
}

interface Summary {
  skillId: string;
  name: string;
  before: number | null;
  after: number;
  theta: number;
  se: number;
  items: number;
}

function difficultyLabel(b: number) {
  if (b <= -1.2) return { label: "Warm-up", tone: "good" as const };
  if (b <= -0.3) return { label: "Easy", tone: "good" as const };
  if (b <= 0.6) return { label: "Moderate", tone: "volt" as const };
  if (b <= 1.4) return { label: "Hard", tone: "warn" as const };
  return { label: "Expert", tone: "bad" as const };
}

export default function AssessmentPage() {
  const { state, refresh } = useApp();
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [item, setItem] = useState<Item | null>(null);
  const [diag, setDiag] = useState<Diagnostics | null>(null);
  const [skillIds, setSkillIds] = useState<string[]>([]);
  const [answers, setAnswers] = useState<AssessmentAnswer[]>([]);
  const [asked, setAsked] = useState<string[]>([]);
  const [chosen, setChosen] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{
    correct: boolean;
    answer: number;
    why: string;
    surprise: string | null;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<Summary[] | null>(null);
  const shownAt = useRef<number>(Date.now());

  const fetchNext = useCallback(
    async (nextAnswers: AssessmentAnswer[], nextAsked: string[], ids?: string[]) => {
      setLoading(true);
      try {
        const res = await fetch("/api/assessment", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            action: "next",
            answers: nextAnswers,
            asked: nextAsked,
            skillIds: ids ?? (skillIds.length ? skillIds : undefined),
          }),
        });
        const json = await res.json();
        if (json.skillIds) setSkillIds(json.skillIds);
        if (json.done) {
          await submit(nextAnswers, nextAsked, json.skillIds ?? ids ?? skillIds);
          return;
        }
        setItem(json.item);
        setDiag(json.diagnostics);
        setChosen(null);
        setFeedback(null);
        shownAt.current = Date.now();
      } finally {
        setLoading(false);
      }
    },
    [skillIds],
  );

  async function submit(a: AssessmentAnswer[], asked2: string[], ids: string[]) {
    setLoading(true);
    const res = await fetch("/api/assessment", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "submit", answers: a, asked: asked2, skillIds: ids }),
    });
    const json = await res.json();
    setSummary(json.summary ?? []);
    setPhase("done");
    setLoading(false);
    await refresh();
  }

  async function start() {
    setPhase("running");
    setAnswers([]);
    setAsked([]);
    setSummary(null);
    await fetchNext([], []);
  }

  async function choose(idx: number) {
    if (!item || chosen !== null) return;
    setChosen(idx);
    const res = await fetch("/api/assessment/answer", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ questionId: item.id, chosen: idx, theta: diag?.theta }),
    });
    const json = await res.json();
    setFeedback(json);
    const entry: AssessmentAnswer = {
      questionId: item.id,
      skillId: item.skillId,
      chosen: idx,
      correct: json.correct,
      ms: Date.now() - shownAt.current,
    };
    setAnswers((prev) => [...prev, entry]);
    setAsked((prev) => [...prev, item.id]);
  }

  async function next() {
    await fetchNext(answers, asked);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (phase !== "running") return;
      if (chosen === null && item && /^[1-4]$/.test(e.key)) {
        const i = Number(e.key) - 1;
        if (i < item.options.length) void choose(i);
      } else if (chosen !== null && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        void next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const progressPct = diag ? ((diag.index - 1) / diag.total) * 100 : 0;

  // ------------------------------------------------------------- results
  if (phase === "done" && summary) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Card className="p-6">
          <SectionTitle
            eyebrow="Assessment complete"
            title="Your levels are now evidence, not claims"
            sub="θ is the ability estimate on a logit scale; ± is the standard error. The engine stopped testing each skill once that error was small enough to be useful — that's why some skills took two questions and others took five."
          />
          <div className="space-y-2">
            {summary
              .slice()
              .sort((a, b) => b.after - a.after)
              .map((s) => {
                const delta = s.before === null ? null : s.after - s.before;
                return (
                  <div key={s.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[13.5px] font-medium text-white">{s.name}</span>
                      <div className="flex items-center gap-2.5">
                        {delta !== null && Math.abs(delta) >= 2 && (
                          <Badge tone={delta > 0 ? "good" : "bad"}>
                            {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                            {delta > 0 ? "+" : ""}
                            {delta} vs self-report
                          </Badge>
                        )}
                        <span className="font-mono text-[11px] text-mist-500">
                          θ={s.theta.toFixed(2)} ±{s.se.toFixed(2)} · {s.items} items
                        </span>
                        <span className="font-mono text-base font-semibold text-white">{s.after}</span>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Meter value={s.after} tone={s.after >= 65 ? "good" : s.after >= 40 ? "volt" : "warn"} />
                    </div>
                  </div>
                );
              })}
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/careers" className="btn btn-primary">
              See what fits me now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard" className="btn btn-ghost">
              Back to dashboard
            </Link>
            <button onClick={() => void start()} className="btn btn-ghost">
              Run it again
            </button>
          </div>
        </Card>
      </div>
    );
  }

  // --------------------------------------------------------------- intro
  if (phase === "idle") {
    const verified = Object.values(state?.profile.skills ?? {}).filter((s) => s.verified).length;
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Card className="p-7">
          <div className="flex items-start gap-4">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-volt-500 to-aqua-500">
              <BrainCircuit className="h-5 w-5 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">Adaptive skill assessment</h1>
              <p className="mt-2 text-[14px] leading-relaxed text-mist-300">
                Not a quiz. A measurement. Each question is chosen to maximise information about
                your ability <em>at your current estimate</em>, using a two-parameter logistic IRT
                model. Get one right and the next gets harder; get one wrong and it backs off — and the skills it's least certain about get more of your time.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            {[
              ["~12 min", "Up to 18 questions"],
              ["Uneven by design", "More items go to the skills it's least sure about"],
              ["Priors used", "Your resume seeds the starting estimate"],
            ].map(([a, b]) => (
              <div key={a} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                <div className="font-mono text-[15px] font-semibold text-white">{a}</div>
                <div className="mt-0.5 text-[11.5px] leading-snug text-mist-500">{b}</div>
              </div>
            ))}
          </div>

          {verified > 0 && (
            <div className="mt-4 rounded-xl border border-emerald-400/25 bg-emerald-400/[0.06] p-3.5 text-[12.5px] text-emerald-200">
              You already have {verified} verified skills. Running it again will re-estimate them with
              fresh evidence.
            </div>
          )}

          <button onClick={() => void start()} className="btn btn-primary mt-6 !px-6 !py-3">
            Start assessment <ArrowRight className="h-4 w-4" />
          </button>
          <p className="mt-3 text-[11.5px] text-mist-500">
            Tip: press <kbd className="rounded border border-ink-600 px-1 font-mono">1</kbd>–
            <kbd className="rounded border border-ink-600 px-1 font-mono">4</kbd> to answer and{" "}
            <kbd className="rounded border border-ink-600 px-1 font-mono">Enter</kbd> to continue.
          </p>
        </Card>
      </div>
    );
  }

  // ------------------------------------------------------------- running
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      {/* live diagnostics strip */}
      <Card className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-mist-500">
            <Activity className="h-3.5 w-3.5 text-volt-300" />
            Live estimate
          </div>
          <span className="font-mono text-[11px] text-mist-400">
            {diag ? `${diag.index} / ${diag.total}` : "—"}
          </span>
        </div>
        <Meter value={progressPct} tone="volt" />
        {diag && (
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="font-mono text-[15px] font-semibold text-white">{diag.theta.toFixed(2)}</div>
              <div className="text-[10px] uppercase tracking-wider text-mist-500">ability θ</div>
            </div>
            <div>
              <div className="font-mono text-[15px] font-semibold text-white">±{diag.se.toFixed(2)}</div>
              <div className="text-[10px] uppercase tracking-wider text-mist-500">std error</div>
            </div>
            <div>
              <div className="font-mono text-[15px] font-semibold text-aqua-400">{diag.info.toFixed(2)}</div>
              <div className="text-[10px] uppercase tracking-wider text-mist-500">item info</div>
            </div>
          </div>
        )}
      </Card>

      {loading && !item ? (
        <Card className="p-12">
          <div className="flex items-center justify-center gap-2 text-mist-400">
            <Loader2 className="h-4 w-4 animate-spin" /> Selecting the most informative question…
          </div>
        </Card>
      ) : item ? (
        <Card className="p-6">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <Badge tone="volt">{item.skillName}</Badge>
            <Badge tone={difficultyLabel(item.difficulty).tone}>
              {difficultyLabel(item.difficulty).label} · b={item.difficulty.toFixed(1)}
            </Badge>
          </div>

          <h2 className="text-[16.5px] font-semibold leading-relaxed text-white">{item.stem}</h2>

          <div className="mt-5 space-y-2">
            {item.options.map((opt, i) => {
              const isChosen = chosen === i;
              const isAnswer = feedback && feedback.answer === i;
              const wrong = feedback && isChosen && !feedback.correct;
              return (
                <button
                  key={i}
                  onClick={() => void choose(i)}
                  disabled={chosen !== null}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-xl border p-3.5 text-left transition-all",
                    !feedback && "border-ink-600 bg-ink-850 hover:border-volt-500/50 hover:bg-ink-800",
                    isAnswer && "border-emerald-400/60 bg-emerald-400/[0.1]",
                    wrong && "border-rose-400/60 bg-rose-400/[0.1]",
                    feedback && !isAnswer && !wrong && "border-ink-700 bg-ink-900 opacity-55",
                  )}
                >
                  <span
                    className={cn(
                      "grid h-6 w-6 shrink-0 place-items-center rounded-md border font-mono text-[11px]",
                      isAnswer
                        ? "border-emerald-400 bg-emerald-400 text-ink-950"
                        : wrong
                          ? "border-rose-400 bg-rose-400 text-ink-950"
                          : "border-ink-500 text-mist-400",
                    )}
                  >
                    {isAnswer ? <Check className="h-3.5 w-3.5" /> : wrong ? <X className="h-3.5 w-3.5" /> : i + 1}
                  </span>
                  <span className="text-[13.5px] leading-snug text-mist-100">{opt}</span>
                </button>
              );
            })}
          </div>

          {feedback && (
            <div className="mt-4 space-y-3">
              <div
                className={cn(
                  "rounded-xl border p-3.5",
                  feedback.correct
                    ? "border-emerald-400/30 bg-emerald-400/[0.07]"
                    : "border-rose-400/30 bg-rose-400/[0.07]",
                )}
              >
                <div className="mb-1 flex items-center gap-2">
                  <span className={cn("text-[12px] font-semibold", feedback.correct ? "text-emerald-300" : "text-rose-300")}>
                    {feedback.correct ? "Correct" : "Not quite"}
                  </span>
                  {feedback.surprise === "above-estimate" && (
                    <Badge tone="good">above the model&apos;s expectation — difficulty going up</Badge>
                  )}
                  {feedback.surprise === "below-estimate" && (
                    <Badge tone="warn">below expectation — backing off</Badge>
                  )}
                </div>
                <p className="text-[13px] leading-relaxed text-mist-200">{feedback.why}</p>
              </div>

              <button onClick={() => void next()} disabled={loading} className="btn btn-primary w-full !py-2.5">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ChevronRight className="h-4 w-4" />}
                Next question
              </button>
            </div>
          )}
        </Card>
      ) : (
        <Empty title="Nothing to ask" body="The item bank has no questions for your selected skills." />
      )}

      <p className="text-center text-[11px] text-mist-600">
        Answers are graded server-side — the answer key never reaches your browser.
      </p>
    </div>
  );
}
