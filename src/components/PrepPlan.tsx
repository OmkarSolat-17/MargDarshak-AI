"use client";

import { useEffect, useState } from "react";
import { BookOpen, Building2, CheckCircle2, ExternalLink, Loader2, Quote, Target } from "lucide-react";
import { Badge, Card, Empty, Meter, Ring, SectionTitle, cn } from "./ui";
import type { PrepPlan as Plan } from "@/lib/ai/prep";

const PRIORITY_TONE = { must: "bad", should: "warn", polish: "neutral" } as const;

export function PrepPlan() {
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [openRound, setOpenRound] = useState(0);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/prep", { cache: "no-store" });
      const json = await res.json();
      if (json.ok) setPlan(json.plan);
      else setError(json.error);
    })();
  }, []);

  if (error) return <Empty title="No prep plan yet" body={error} />;
  if (!plan)
    return (
      <Card className="p-10">
        <div className="flex items-center justify-center gap-2 text-mist-400">
          <Loader2 className="h-4 w-4 animate-spin" /> Building your prep plan…
        </div>
      </Card>
    );

  const doneCount = Object.values(checked).filter(Boolean).length;

  return (
    <div className="space-y-4">
      {/* ───────────────────────── loop overview */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-5">
          <Ring value={plan.readinessPct} size={96} stroke={8} label="prep" />
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold text-white">
              What a {plan.roleTitle} loop actually tests
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mist-400">
              Weighted by how much of a typical Indian hiring loop each round represents. Topics are
              pulled from your own gap list, not a generic checklist.
            </p>
            <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full">
              {plan.rounds.map((r, i) => (
                <div
                  key={r.name}
                  className={cn(
                    "h-full",
                    ["bg-volt-500", "bg-aqua-500", "bg-amber-400", "bg-emerald-400", "bg-rose-400"][i % 5],
                  )}
                  style={{ width: `${r.weight}%` }}
                  title={`${r.name} · ${r.weight}%`}
                />
              ))}
            </div>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
              {plan.rounds.map((r, i) => (
                <span key={r.name} className="flex items-center gap-1.5 text-[11px] text-mist-400">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      ["bg-volt-500", "bg-aqua-500", "bg-amber-400", "bg-emerald-400", "bg-rose-400"][i % 5],
                    )}
                  />
                  {r.name} {r.weight}%
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* ───────────────────────── rounds */}
      <div className="flex flex-wrap gap-1.5">
        {plan.rounds.map((r, i) => (
          <button
            key={r.name}
            onClick={() => setOpenRound(i)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-[12px] font-medium transition-colors",
              openRound === i
                ? "border-volt-500/50 bg-volt-500/15 text-volt-200"
                : "border-ink-600 text-mist-500 hover:text-mist-200",
            )}
          >
            {r.name}
          </button>
        ))}
      </div>

      {plan.rounds[openRound] && (
        <Card className="p-5">
          <SectionTitle
            eyebrow={`${plan.rounds[openRound].weight}% of the loop`}
            title={plan.rounds[openRound].name}
            sub={plan.rounds[openRound].what}
          />

          <div className="space-y-2">
            {plan.rounds[openRound].topics.map((t) => (
              <div key={t.id} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-white">{t.label}</span>
                    <Badge tone={PRIORITY_TONE[t.priority]}>{t.priority}</Badge>
                  </div>
                  <span className="font-mono text-[11px] text-mist-400">{t.level}/100</span>
                </div>
                <Meter className="mt-2" value={t.level} tone={t.level >= 60 ? "good" : t.level >= 35 ? "volt" : "bad"} />
                <p className="mt-1.5 text-[11.5px] leading-snug text-mist-500">{t.why}</p>
                {t.resources.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {t.resources.map((r) => (
                      <a
                        key={r.id}
                        href={r.url}
                        target="_blank"
                        rel="noreferrer"
                        className="chip transition-colors hover:border-volt-500/50 hover:text-white"
                      >
                        <BookOpen className="h-2.5 w-2.5" />
                        {r.title.length > 36 ? `${r.title.slice(0, 35)}…` : r.title}
                        <ExternalLink className="h-2.5 w-2.5 opacity-50" />
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-xl border border-volt-500/25 bg-volt-500/[0.06] p-3.5">
            <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-volt-300">
              How this round is actually won
            </div>
            <ul className="space-y-1">
              {plan.rounds[openRound].tips.map((tip) => (
                <li key={tip} className="flex gap-1.5 text-[12.5px] leading-snug text-mist-200">
                  <span className="text-volt-400">▸</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </Card>
      )}

      {/* ───────────────────────── STAR bank */}
      <Card className="p-5">
        <SectionTitle
          eyebrow="Behavioural"
          title="Your story bank"
          sub="Eight prepared stories cover almost every behavioural prompt you will ever be asked. Write them once; reuse them for three years."
        />
        <div className="grid gap-2 sm:grid-cols-2">
          {plan.starPrompts.map((s) => (
            <div key={s.id} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
              <div className="flex items-center gap-2">
                <Quote className="h-3 w-3 shrink-0 text-mist-500" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-mist-500">{s.theme}</span>
              </div>
              <p className="mt-1.5 text-[12.5px] font-medium leading-snug text-mist-100">{s.prompt}</p>
              <p className="mt-1 text-[11.5px] leading-snug text-mist-500">{s.hint}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* ───────────────────────── checklist + company notes */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle
            eyebrow={`${doneCount}/${plan.checklist.length} done`}
            title="Before you apply"
          />
          <div className="space-y-1.5">
            {plan.checklist.map((c) => {
              const on = checked[c.id];
              return (
                <button
                  key={c.id}
                  onClick={() => setChecked((p) => ({ ...p, [c.id]: !on }))}
                  className={cn(
                    "flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-all",
                    on ? "border-emerald-400/30 bg-emerald-400/[0.06]" : "border-ink-600 bg-ink-850 hover:border-ink-500",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border",
                      on ? "border-emerald-400 bg-emerald-400" : "border-ink-500",
                    )}
                  >
                    {on && <CheckCircle2 className="h-3 w-3 text-ink-950" />}
                  </span>
                  <span className={cn("text-[12.5px] leading-snug", on ? "text-mist-500 line-through" : "text-mist-200")}>
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle eyebrow="Context" title="Where you apply changes the game" />
          <div className="space-y-2">
            {plan.companyNotes.map((n) => (
              <div key={n.kind} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                <div className="flex items-center gap-1.5">
                  <Building2 className="h-3 w-3 text-mist-500" />
                  <span className="text-[12.5px] font-semibold text-white">{n.kind}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-mist-400">{n.note}</p>
              </div>
            ))}
          </div>
          <div className="mt-3 flex items-start gap-2 text-[11.5px] text-mist-500">
            <Target className="mt-0.5 h-3 w-3 shrink-0" />
            Every topic above is pulled from your gap analysis for {plan.roleTitle}, so this list
            changes as you do.
          </div>
        </Card>
      </div>
    </div>
  );
}
