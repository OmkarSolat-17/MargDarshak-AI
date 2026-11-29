"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Info,
  Clock,
  Download,
  ExternalLink,
  Flag,
  Hammer,
  Layers,
  Lock,
  Rocket,
  Sliders,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, SectionTitle, Skeleton, Tooltip, cn } from "@/components/ui";
import { PlanDiff } from "@/components/PlanDiff";
import { PROJECT_BY_ID } from "@/lib/data/projects";
import { CATEGORY_META, SKILL_BY_ID, type SkillCategory } from "@/lib/data/skills";

function Markdownish({ text }: { text: string }) {
  const html = text
    .split("\n\n")
    .map((para) =>
      `<p>${para
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
        .replace(/\n/g, "<br/>")}</p>`,
    )
    .join("");
  return <div className="prose-tj" dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function RoadmapPage() {
  const { state, loading, toggle, patchProfile, busy } = useApp();
  const [openPhase, setOpenPhase] = useState<number | null>(0);
  const [view, setView] = useState<"phases" | "weeks">("phases");

  const thisWeek = useMemo(() => {
    if (!state?.roadmap) return null;
    const done = state.progress.completedTasks.length;
    const idx = Math.min(state.roadmap.weeks.length - 1, Math.floor(done / 3));
    return state.roadmap.weeks[idx] ?? state.roadmap.weeks[0];
  }, [state]);

  const nextTasks = useMemo(() => {
    if (!state?.roadmap) return [];
    const doneSet = new Set(state.progress.completedTasks);
    return state.roadmap.weeks
      .flatMap((w) => w.tasks)
      .filter((t) => !doneSet.has(t.id))
      .slice(0, 3);
  }, [state]);

  const criticalPathNodes = useMemo(() => {
    if (!state?.roadmap) return [];
    return state.roadmap.criticalPath
      .map((id) => SKILL_BY_ID.get(id))
      .filter(Boolean)
      .map((s) => ({
        id: s!.id,
        name: s!.name,
        category: s!.category as SkillCategory,
        level: state.profile.skills[s!.id]?.level ?? 0,
      }));
  }, [state]);

  if (loading) return <Skeleton className="h-96 w-full" />;

  if (!state?.roadmap || !state.targetRoleId) {
    return (
      <Empty
        title="No roadmap yet"
        body="A roadmap needs a destination. Pick a target role and the planner will order your gaps over the prerequisite graph and pack them into your weekly hours."
        action={
          <Link href="/careers" className="btn btn-primary">
            Choose a target <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  const { roadmap, progress, profile } = state;
  const totalTasks = roadmap.weeks.reduce((s, w) => s + w.tasks.length, 0);
  const doneTasks = progress.completedTasks.length;
  const pct = totalTasks ? (doneTasks / totalTasks) * 100 : 0;

  return (
    <div className="space-y-5">
      {state.diff && <PlanDiff diff={state.diff} />}

      {/* --------------------------------------------------------- header */}
      <Card className="relative overflow-hidden p-6">
        <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-aqua-500/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-aqua-400">
                Personalised roadmap
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-white">{roadmap.roleTitle}</h1>
              <div className="mt-2 flex flex-wrap gap-2">
                <Badge tone="volt">
                  <CalendarDays className="h-3 w-3" />
                  {roadmap.totalWeeks} weeks
                </Badge>
                <Badge tone="neutral">
                  <Clock className="h-3 w-3" />~{roadmap.totalHours} hours
                </Badge>
                <Badge tone="neutral">
                  <Layers className="h-3 w-3" />
                  {roadmap.phases.length} phases
                </Badge>
                <Badge tone="aqua">
                  <Hammer className="h-3 w-3" />
                  {roadmap.projects.length} projects
                </Badge>
                <Badge tone="good">{profile.hoursPerWeek}h/week</Badge>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`/api/roadmap/export?roleId=${roadmap.roleId}`} className="btn btn-ghost !text-[12.5px]">
                <Download className="h-3.5 w-3.5" /> Export Markdown
              </a>
              <Link href="/mentor" className="btn btn-primary !text-[12.5px]">
                Ask about this plan <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* The narrative is good, but four paragraphs before the first task
              buried the thing a student came here to do. Collapsed by default. */}
          <details className="group mt-5 max-w-3xl">
            <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-lg border border-ink-600 bg-ink-850 px-3 py-1.5 text-[12px] font-medium text-mist-300 transition-colors hover:border-volt-500/40 hover:text-white">
              <Info className="h-3.5 w-3.5" />
              Why this plan?
              <ChevronDown className="h-3 w-3 transition-transform group-open:rotate-180" />
            </summary>
            <div className="mt-3">
              <Markdownish text={roadmap.narrative} />
            </div>
          </details>

          {/* What this horizon actually buys — the headline a student can act on */}
          <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-aqua-500/25 bg-aqua-500/[0.06] p-4">
            <Flag className="h-4 w-4 shrink-0 text-aqua-400" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-aqua-400">
                What your {roadmap.horizon.weeks} weeks buy you
              </div>
              <div className="mt-0.5 text-[13.5px] text-mist-200">
                <strong className="text-white">{roadmap.horizon.stageNow}</strong>
                <ArrowRight className="mx-1.5 inline h-3 w-3 text-mist-500" />
                <strong className="text-white">{roadmap.horizon.stageAtEnd}</strong>
                {roadmap.horizon.lifts ? (
                  <span className="text-mist-400"> — {roadmap.horizon.unlocks.toLowerCase()}</span>
                ) : (
                  <span className="text-mist-400">
                    {" "}
                    — not a new stage, but it clears the gaps blocking everything after.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-3">
            <Meter value={pct} tone={pct >= 60 ? "good" : "volt"} className="!h-2" />
            <span className="shrink-0 font-mono text-[11px] text-mist-400">
              {doneTasks}/{totalTasks} tasks
            </span>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------- do this next */}
      {nextTasks.length > 0 && (
        <Card className="p-5">
          <SectionTitle
            eyebrow={`Week ${thisWeek?.week ?? 1} of ${roadmap.totalWeeks}`}
            title="Do this next"
            sub="The plan re-sequences itself every time you tick one of these off."
          />
          <div className="space-y-2">
            {nextTasks.map((t, i) => (
              <button
                key={t.id}
                onClick={() => void toggle({ taskId: t.id, done: true })}
                className="flex w-full items-start gap-3 rounded-xl border border-ink-600 bg-ink-850 p-3.5 text-left transition-all hover:border-volt-500/50"
              >
                <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-volt-500/40 bg-volt-500/10 font-mono text-[11px] font-bold text-volt-300">
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] font-medium leading-snug text-mist-100">{t.label}</span>
                  <span className="mt-1 inline-flex items-center gap-2">
                    <Badge tone={t.kind === "build" ? "aqua" : t.kind === "prove" ? "good" : "neutral"}>
                      {t.kind}
                    </Badge>
                    <span className="font-mono text-[10.5px] text-mist-500">
                      <Clock className="mr-0.5 inline h-2.5 w-2.5" />
                      {t.hours}h
                    </span>
                  </span>
                </span>
                <span className="shrink-0 self-center text-[11px] font-semibold text-mist-600">mark done</span>
              </button>
            ))}
          </div>
        </Card>
      )}

      {/* ------------------------------------------------- tuning + path */}
      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        <Card className="p-5">
          <SectionTitle
            eyebrow="Replan"
            title="Change the constraints"
            sub="Both numbers feed every hour estimate. Move them and the whole plan recomputes."
          />
          <div className="space-y-5">
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <label className="label !mb-0">Hours per week</label>
                <span className="font-mono text-base font-semibold text-white">{profile.hoursPerWeek}h</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={profile.hoursPerWeek}
                onChange={(e) => void patchProfile({ hoursPerWeek: Number(e.target.value) })}
                className="w-full accent-indigo-500"
                disabled={busy === "profile"}
              />
            </div>
            <div>
              <div className="mb-2 flex items-baseline justify-between">
                <label className="label !mb-0">Horizon</label>
                <span className="font-mono text-base font-semibold text-white">{profile.horizonWeeks}w</span>
              </div>
              <input
                type="range"
                min={4}
                max={52}
                value={profile.horizonWeeks}
                onChange={(e) => void patchProfile({ horizonWeeks: Number(e.target.value) })}
                className="w-full accent-cyan-500"
                disabled={busy === "profile"}
              />
            </div>
            <div className="flex items-start gap-2 rounded-lg border border-ink-600 bg-ink-850 p-3 text-[11.5px] leading-relaxed text-mist-400">
              <Sliders className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mist-500" />
              35% of every week is reserved for building rather than studying. That ratio is the
              single thing most self-taught plans get wrong.
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle
            eyebrow="Dependency graph"
            title="Critical path"
            sub="Topologically ordered over the skill prerequisite DAG. Everything downstream is blocked until these clear."
          />
          <div className="flex flex-wrap items-center gap-1.5">
            {criticalPathNodes.map((n, i) => (
              <div key={n.id} className="flex items-center gap-1.5">
                <div
                  className="rounded-lg border px-2.5 py-1.5"
                  style={{
                    borderColor: `${CATEGORY_META[n.category].color}44`,
                    background: `${CATEGORY_META[n.category].color}10`,
                  }}
                >
                  <div className="text-[11.5px] font-medium text-mist-100">{n.name}</div>
                  <div className="mt-1 h-1 w-full overflow-hidden rounded bg-ink-700">
                    <div
                      className="h-full rounded"
                      style={{ width: `${n.level}%`, background: CATEGORY_META[n.category].color }}
                    />
                  </div>
                </div>
                {i < criticalPathNodes.length - 1 && (
                  <svg width="18" height="8" className="shrink-0 text-ink-500">
                    <line x1="0" y1="4" x2="18" y2="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" className="dash-flow" />
                  </svg>
                )}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* ----------------------------------------------------- view switch */}
      <div className="flex items-center gap-2">
        <div className="flex rounded-lg border border-ink-600 bg-ink-900 p-0.5">
          {(["phases", "weeks"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-3.5 py-1.5 text-[12px] font-medium capitalize transition-colors",
                view === v ? "bg-volt-500/20 text-volt-200" : "text-mist-500 hover:text-mist-200",
              )}
            >
              {v === "phases" ? "By phase" : "Week by week"}
            </button>
          ))}
        </div>
      </div>

      {/* ---------------------------------------------------------- phases */}
      {view === "phases" && (
        <div className="space-y-3">
          {roadmap.phases.map((ph) => {
            const open = openPhase === ph.index;
            return (
              <Card key={ph.index} className="overflow-hidden">
                <button
                  onClick={() => setOpenPhase(open ? null : ph.index)}
                  className="flex w-full items-center gap-4 p-5 text-left"
                >
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-volt-500/30 bg-volt-500/10 font-mono text-[15px] font-bold text-volt-300">
                    {ph.index + 1}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-[15.5px] font-semibold text-white">{ph.title}</h3>
                    <p className="mt-0.5 text-[12.5px] text-mist-400">{ph.goal}</p>
                  </div>
                  <div className="hidden shrink-0 items-center gap-2 sm:flex">
                    <Badge tone="neutral">
                      W{ph.startWeek}–{ph.endWeek}
                    </Badge>
                    <Badge tone="neutral">{ph.hours}h</Badge>
                    {ph.projectIds.length > 0 && <Badge tone="aqua">{ph.projectIds.length} project</Badge>}
                  </div>
                  <ChevronDown
                    className={cn("h-4 w-4 shrink-0 text-mist-500 transition-transform", open && "rotate-180")}
                  />
                </button>

                {open && (
                  <div className="space-y-4 border-t border-ink-700 p-5">
                    <div className="rounded-lg border border-emerald-400/20 bg-emerald-400/[0.05] px-3.5 py-2.5 text-[12.5px] text-emerald-200">
                      <CheckCircle2 className="mr-1.5 inline h-3.5 w-3.5" />
                      {ph.outcome}
                    </div>

                    <div className="space-y-2.5">
                      {ph.skills.map((s) => (
                        <div key={s.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ background: CATEGORY_META[s.category as SkillCategory]?.color }}
                              />
                              <span className="text-[13.5px] font-semibold text-white">{s.name}</span>
                              {s.isPrereq && (
                                <Badge tone="neutral">
                                  <Lock className="h-2.5 w-2.5" /> prerequisite
                                </Badge>
                              )}
                              <Badge tone={s.tier === "critical" ? "bad" : s.tier === "important" ? "warn" : "neutral"}>
                                {s.tier}
                              </Badge>
                              {s.partial && (
                                <Tooltip text="Your horizon doesn't fit this skill's full target, so the plan takes it as far as the time allows rather than pretending otherwise.">
                                  <Badge tone="warn">horizon-capped</Badge>
                                </Tooltip>
                              )}
                            </div>
                            <div className="flex items-center gap-2 font-mono text-[11px] text-mist-400">
                              <span>
                                {s.fromLevel} → {s.toLevel}
                              </span>
                              <span className="text-mist-600">·</span>
                              <span>{s.hours}h</span>
                            </div>
                          </div>

                          <Meter className="mt-2.5" value={s.fromLevel} target={s.toLevel} tone="volt" />

                          {s.resources.length > 0 && (
                            <div className="mt-3 space-y-1.5">
                              {s.resources.map((r) => (
                                <a
                                  key={r.id}
                                  href={r.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-3 py-2 transition-colors hover:border-volt-500/40"
                                >
                                  <BookOpen className="h-3.5 w-3.5 shrink-0 text-mist-500" />
                                  <span className="min-w-0 flex-1 truncate text-[12px] text-mist-200">{r.title}</span>
                                  <span className="shrink-0 text-[10.5px] text-mist-500">
                                    {r.provider} · {r.hours}h
                                  </span>
                                  {r.free && <Badge tone="good">free</Badge>}
                                  <ExternalLink className="h-3 w-3 shrink-0 text-mist-600" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    {ph.projectIds.map((pid) => {
                      const proj = PROJECT_BY_ID.get(pid);
                      const planned = roadmap.projects.find((p) => p.projectId === pid);
                      if (!proj) return null;
                      const done = progress.completedProjects.includes(pid);
                      return (
                        <div
                          key={pid}
                          className={cn(
                            "rounded-xl border p-4",
                            done ? "border-emerald-400/35 bg-emerald-400/[0.06]" : "border-aqua-500/30 bg-aqua-500/[0.05]",
                          )}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <Rocket className="h-4 w-4 shrink-0 text-aqua-400" />
                                <h4 className="text-[14px] font-semibold text-white">{proj.title}</h4>
                                <Badge tone="aqua">~{proj.hours}h</Badge>
                              </div>
                              <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-mist-300">
                                {proj.summary}
                              </p>
                              {planned && (
                                <p className="mt-1.5 text-[11px] text-aqua-300/90">
                                  Selected by set-cover: exercises {planned.coverageShare}% of your remaining gap
                                  priority ({planned.coveredSkills.length} skills).
                                </p>
                              )}
                            </div>
                            <button
                              onClick={() => void toggle({ projectId: pid, done: !done })}
                              className={cn("btn shrink-0 !py-2 !text-[12px]", done ? "btn-ghost" : "btn-primary")}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {done ? "Shipped" : "Mark shipped"}
                            </button>
                          </div>

                          <div className="mt-3 grid gap-3 sm:grid-cols-2">
                            <div>
                              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-mist-500">
                                Deliverables
                              </div>
                              <ul className="space-y-1">
                                {proj.deliverables.map((d) => (
                                  <li key={d} className="flex gap-1.5 text-[12px] leading-snug text-mist-300">
                                    <span className="text-mist-600">▸</span>
                                    {d}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            <div>
                              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-mist-500">
                                Stretch
                              </div>
                              <ul className="space-y-1">
                                {proj.stretch.map((d) => (
                                  <li key={d} className="flex gap-1.5 text-[12px] leading-snug text-mist-500">
                                    <span className="text-mist-600">▸</span>
                                    {d}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {/* ----------------------------------------------------------- weeks */}
      {view === "weeks" && (
        <div className="grid gap-3 md:grid-cols-2">
          {roadmap.weeks.map((w) => {
            const weekDone = w.tasks.every((t) => progress.completedTasks.includes(t.id));
            return (
              <Card key={w.week} className={cn("p-4", weekDone && "!border-emerald-400/30")}>
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[13px] font-semibold text-white">Week {w.week}</span>
                    {weekDone && <Badge tone="good">done</Badge>}
                  </div>
                  <span className="font-mono text-[11px] text-mist-500">{w.hours}h</span>
                </div>
                <div className="space-y-1.5">
                  {w.tasks.map((t) => {
                    const done = progress.completedTasks.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        onClick={() => void toggle({ taskId: t.id, done: !done })}
                        className={cn(
                          "flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-all",
                          done
                            ? "border-emerald-400/25 bg-emerald-400/[0.05]"
                            : "border-ink-700 bg-ink-850 hover:border-volt-500/40",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 grid h-3.5 w-3.5 shrink-0 place-items-center rounded-sm border",
                            done ? "border-emerald-400 bg-emerald-400" : "border-ink-500",
                          )}
                        >
                          {done && (
                            <svg viewBox="0 0 12 12" className="h-2 w-2 text-ink-950">
                              <path d="M2 6.2 4.6 8.8 10 3.4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className={cn("block text-[12px] leading-snug", done ? "text-mist-500 line-through" : "text-mist-200")}>
                            {t.label}
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1.5">
                            <Badge tone={t.kind === "build" ? "aqua" : t.kind === "prove" ? "good" : "neutral"}>
                              {t.kind}
                            </Badge>
                            <span className="font-mono text-[10px] text-mist-600">{t.hours}h</span>
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* ------------------------------------------------ beyond the horizon */}
      {roadmap.horizon.deferred.length > 0 && (
        <Card className="border-dashed p-5">
          <SectionTitle
            eyebrow={`${roadmap.horizon.deferred.length} skills · ${roadmap.horizon.deferred.reduce((s, d) => s + d.hours, 0)}h`}
            title="Beyond your horizon — deliberately, not accidentally"
            sub={`These are real requirements for this role that ${roadmap.horizon.weeks} weeks at ${roadmap.hoursPerWeek}h cannot honestly cover. Most tools quietly promise everything; we'd rather name what's left. Closing all of it takes about ${roadmap.horizon.weeksForEverything} weeks at this pace.`}
          />
          <div className="flex flex-wrap gap-2">
            {roadmap.horizon.deferred.map((d) => (
              <span key={d.skillId} className="chip !border-dashed">
                {d.name}
                <span className="font-mono text-mist-600">{d.hours}h</span>
              </span>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-mist-400">
            <Sliders className="h-3.5 w-3.5 text-mist-500" />
            Raise your weekly hours or extend the horizon above and these move into the plan automatically.
          </div>
        </Card>
      )}
    </div>
  );
}
