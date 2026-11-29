"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  Loader2,
  Mic,
  RefreshCw,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, Ring, SectionTitle, cn } from "@/components/ui";
import type { AnswerGrade, InterviewQuestion } from "@/lib/ai/interview";
import { PrepPlan } from "@/components/PrepPlan";

const KIND_TONE: Record<string, "volt" | "aqua" | "good" | "warn" | "neutral"> = {
  behavioural: "aqua",
  technical: "volt",
  "system-design": "warn",
  project: "good",
  "role-fit": "neutral",
};

export default function InterviewPage() {
  const { state } = useApp();
  const [tab, setTab] = useState<"prep" | "mock">("prep");
  const [questions, setQuestions] = useState<InterviewQuestion[] | null>(null);
  const [source, setSource] = useState<string>("");
  const [roleTitle, setRoleTitle] = useState("");
  const [idx, setIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const [grades, setGrades] = useState<Record<string, AnswerGrade>>({});
  const [starting, setStarting] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setStarting(true);
    setError(null);
    setGrades({});
    setIdx(0);
    setAnswer("");
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "start", count: 6 }),
      });
      const json = await res.json();
      if (json.ok) {
        setQuestions(json.questions);
        setSource(json.source);
        setRoleTitle(json.roleTitle);
      } else setError(json.error ?? "Couldn't start the interview.");
    } finally {
      setStarting(false);
    }
  }

  async function submit() {
    if (!questions || answer.trim().length < 10) return;
    const q = questions[idx];
    setGrading(true);
    try {
      const res = await fetch("/api/interview", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "grade", question: q, answer }),
      });
      const json = await res.json();
      if (json.ok) setGrades((g) => ({ ...g, [q.id]: json.grade }));
      else setError(json.error ?? "Grading failed.");
    } finally {
      setGrading(false);
    }
  }

  function next() {
    if (!questions) return;
    setIdx((i) => Math.min(questions.length - 1, i + 1));
    setAnswer("");
  }

  const current = questions?.[idx];
  const grade = current ? grades[current.id] : undefined;
  const answered = Object.keys(grades).length;
  const avg =
    answered > 0 ? Math.round(Object.values(grades).reduce((s, g) => s + g.score, 0) / answered) : 0;

  const Tabs = () => (
    <div className="mx-auto mb-4 flex max-w-3xl gap-1.5">
      {(
        [
          ["prep", "Preparation plan"],
          ["mock", "Mock interview"],
        ] as const
      ).map(([k, label]) => (
        <button
          key={k}
          onClick={() => setTab(k)}
          className={cn(
            "rounded-lg border px-4 py-2 text-[12.5px] font-medium transition-colors",
            tab === k
              ? "border-volt-500/50 bg-volt-500/15 text-volt-200"
              : "border-ink-600 text-mist-500 hover:text-mist-200",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );

  if (tab === "prep") {
    return (
      <div className="mx-auto max-w-4xl">
        <Tabs />
        <PrepPlan />
      </div>
    );
  }

  // ------------------------------------------------------------- intro
  if (!questions) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Tabs />
        <Card className="relative overflow-hidden p-7">
          <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-volt-500/10 blur-3xl" />
          <div className="relative">
            <div className="flex items-start gap-4">
              <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-volt-500 to-aqua-500">
                <Mic className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white">AI mock interview</h1>
                <p className="mt-2 text-[14px] leading-relaxed text-mist-300">
                  Not a list of &ldquo;top 50 questions&rdquo;. Every question is generated from{" "}
                  <em className="not-italic text-white">your</em> profile — your verified strengths get
                  probed for depth, your critical gaps get tested honestly, and your own roadmap
                  projects get interrogated. Then your written answers are graded against a rubric.
                </p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ["6 questions", "Behavioural, technical, system design, project"],
                ["Graded", "Structure · evidence · depth · ownership"],
                ["Model answers", "What a 90-scoring response looks like"],
              ].map(([a, b]) => (
                <div key={a} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                  <div className="font-mono text-[14px] font-semibold text-white">{a}</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-mist-500">{b}</div>
                </div>
              ))}
            </div>

            {!state?.targetRoleId && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <p className="text-[12.5px] text-amber-100">
                  No target role set — questions will be generated for your strongest match.{" "}
                  <Link href="/careers" className="underline">
                    Pick a target
                  </Link>{" "}
                  for sharper questions.
                </p>
              </div>
            )}

            {error && (
              <div className="mt-4 rounded-xl border border-rose-400/30 bg-rose-400/[0.07] p-3.5 text-[12.5px] text-rose-300">
                {error}
              </div>
            )}

            <button onClick={() => void start()} disabled={starting} className="btn btn-primary mt-6 !px-6 !py-3">
              {starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {starting ? "Generating your questions…" : "Start mock interview"}
            </button>
            <p className="mt-3 text-[11.5px] text-mist-500">
              {state?.engine.llm
                ? `Questions written live by ${state.engine.provider}, grounded in your profile.`
                : "No AI key configured — you'll get the curated bank selected by your profile, graded heuristically."}
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // ---------------------------------------------------------- interview
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card className="flex flex-wrap items-center gap-3 p-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-[13.5px] font-semibold text-white">{roleTitle} mock interview</span>
            <Badge tone={source === "llm" ? "aqua" : "volt"}>
              {source === "llm" ? "AI-generated" : "curated bank"}
            </Badge>
          </div>
          <div className="mt-1 text-[11.5px] text-mist-500">
            Question {idx + 1} of {questions.length} · {answered} graded
            {answered > 0 && ` · average ${avg}/100`}
          </div>
        </div>
        {answered > 0 && <Ring value={avg} size={46} stroke={4} />}
        <button onClick={() => void start()} className="btn btn-ghost !px-2.5 !py-2" title="New question set">
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </Card>

      <Meter value={((idx + 1) / questions.length) * 100} tone="volt" />

      {current && (
        <Card className="p-6">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge tone={KIND_TONE[current.kind] ?? "neutral"}>{current.kind}</Badge>
            <Badge tone={current.difficulty === "stretch" ? "bad" : current.difficulty === "warm-up" ? "good" : "neutral"}>
              {current.difficulty}
            </Badge>
          </div>

          <h2 className="text-[17px] font-semibold leading-relaxed text-white">{current.question}</h2>

          {current.because && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-volt-500/25 bg-volt-500/[0.06] p-3">
              <Target className="mt-0.5 h-3.5 w-3.5 shrink-0 text-volt-300" />
              <p className="text-[12px] leading-relaxed text-mist-300">
                <span className="font-semibold text-volt-300">Why you&apos;re being asked this: </span>
                {current.because}
              </p>
            </div>
          )}

          {!grade && (
            <>
              <textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                rows={8}
                placeholder="Answer as you would out loud. Aim for 120–180 words — about 90 seconds of speech."
                className="input mt-4 resize-y leading-relaxed"
              />
              <div className="mt-2 flex items-center justify-between">
                <span className="font-mono text-[11px] text-mist-500">
                  {answer.trim().split(/\s+/).filter(Boolean).length} words
                </span>
                <button onClick={() => void submit()} disabled={grading || answer.trim().length < 10} className="btn btn-primary">
                  {grading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Award className="h-4 w-4" />}
                  {grading ? "Grading…" : "Get feedback"}
                </button>
              </div>

              <details className="mt-4 group">
                <summary className="cursor-pointer list-none text-[11.5px] text-mist-500 hover:text-mist-300">
                  <Lightbulb className="mr-1 inline h-3 w-3" />
                  Show what a strong answer contains (spoils it a bit)
                </summary>
                <ul className="mt-2 space-y-1 border-l-2 border-ink-600 pl-3">
                  {current.lookingFor.map((l) => (
                    <li key={l} className="text-[12px] leading-snug text-mist-400">
                      {l}
                    </li>
                  ))}
                </ul>
              </details>
            </>
          )}

          {grade && (
            <div className="mt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-xl border border-ink-600 bg-ink-850 p-4">
                <Ring value={grade.score} size={78} stroke={7} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium text-white">{grade.verdict}</div>
                  <Badge tone={grade.gradedBy === "llm" ? "aqua" : "volt"} className="mt-1.5">
                    graded by {grade.gradedBy === "llm" ? "AI rubric" : "heuristic rubric"}
                  </Badge>
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                {grade.rubric.map((r) => (
                  <div key={r.label} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12.5px] font-medium text-mist-100">{r.label}</span>
                      <span className="font-mono text-[12px] text-white">{r.score}</span>
                    </div>
                    <Meter className="mt-1.5" value={r.score} tone={r.score >= 70 ? "good" : r.score >= 45 ? "volt" : "bad"} />
                    <p className="mt-1.5 text-[11px] leading-snug text-mist-500">{r.note}</p>
                  </div>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.05] p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Worked
                  </div>
                  <ul className="space-y-1.5">
                    {grade.strengths.map((s) => (
                      <li key={s} className="text-[12px] leading-snug text-mist-200">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3.5">
                  <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                    <TriangleAlert className="h-3.5 w-3.5" /> Fix next time
                  </div>
                  <ul className="space-y-1.5">
                    {grade.improvements.map((s) => (
                      <li key={s} className="text-[12px] leading-snug text-mist-200">
                        {s}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-ink-600 bg-ink-900 p-4">
                <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-mist-500">
                  What a 90 looks like
                </div>
                <p className="text-[12.5px] leading-relaxed text-mist-300">{grade.modelAnswer}</p>
              </div>

              <div className="flex gap-2">
                {idx < questions.length - 1 ? (
                  <button onClick={next} className="btn btn-primary">
                    Next question <ChevronRight className="h-4 w-4" />
                  </button>
                ) : (
                  <>
                    <Link href="/roadmap" className="btn btn-primary">
                      Back to my plan <ArrowRight className="h-4 w-4" />
                    </Link>
                    <button onClick={() => void start()} className="btn btn-ghost">
                      <RefreshCw className="h-3.5 w-3.5" /> New set
                    </button>
                  </>
                )}
                <button
                  onClick={() => {
                    setGrades((g) => {
                      const n = { ...g };
                      delete n[current.id];
                      return n;
                    });
                    setAnswer("");
                  }}
                  className="btn btn-ghost"
                >
                  Retry this one
                </button>
              </div>
            </div>
          )}
        </Card>
      )}

      {questions.length > 1 && (
        <Card className="p-4">
          <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-mist-500">All questions</div>
          <div className="flex flex-wrap gap-1.5">
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => {
                  setIdx(i);
                  setAnswer("");
                }}
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-lg border font-mono text-[11px] transition-colors",
                  i === idx
                    ? "border-volt-400 bg-volt-500/20 text-volt-200"
                    : grades[q.id]
                      ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                      : "border-ink-600 text-mist-500 hover:border-ink-500",
                )}
              >
                {grades[q.id] ? grades[q.id].score : i + 1}
              </button>
            ))}
          </div>
        </Card>
      )}

      {questions.length === 0 && <Empty title="No questions" body="Try regenerating." />}
    </div>
  );
}
