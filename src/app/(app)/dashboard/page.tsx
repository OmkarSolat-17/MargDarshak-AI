"use client";

import Link from "next/link";
import { useMemo } from "react";
import {
  ArrowRight,
  BadgeCheck,
  CircleAlert,
  Clock,
  Flame,
  Lightbulb,
  Loader2,
  PlayCircle,
  ShieldQuestion,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, Ring, SectionTitle, Skeleton, Stat, cn } from "@/components/ui";
import { CategoryBars, ProjectionChart, SkillRadar } from "@/components/charts";
import { ScenarioRunner } from "@/components/ScenarioRunner";
import { PlanDiff } from "@/components/PlanDiff";
import { CATEGORY_META, SKILL_BY_ID, shortSkillName, type SkillCategory } from "@/lib/data/skills";
import { resolveRole } from "@/lib/roleRegistry";

export default function DashboardPage() {
  const { state, loading, loadDemo, busy, toggle } = useApp();

  const radar = useMemo(() => {
    if (!state?.gap || !state.targetRoleId) return [];
    const role = resolveRole(state.profile, state.targetRoleId);
    if (!role) return [];
    return [...role.skills]
      .sort((a, b) => b.weight - a.weight)
      .slice(0, 9)
      .map((req) => ({
        skill: shortSkillName(req.skillId),
        you: state.profile.skills[req.skillId]?.level ?? 0,
        target: req.target,
      }));
  }, [state]);

  const byCategory = useMemo(() => {
    if (!state) return [];
    const buckets = new Map<SkillCategory, number[]>();
    for (const s of Object.values(state.profile.skills)) {
      const skill = SKILL_BY_ID.get(s.skillId);
      if (!skill) continue;
      buckets.set(skill.category, [...(buckets.get(skill.category) ?? []), s.level]);
    }
    return Array.from(buckets.entries())
      .map(([cat, levels]) => ({
        category: CATEGORY_META[cat].short,
        level: Math.round(levels.reduce((a, b) => a + b, 0) / levels.length),
        color: CATEGORY_META[cat].color,
      }))
      .sort((a, b) => b.level - a.level);
  }, [state]);

  const thisWeek = useMemo(() => {
    if (!state?.roadmap) return null;
    const done = state.progress.completedTasks.length;
    const idx = Math.min(state.roadmap.weeks.length - 1, Math.floor(done / 3));
    return state.roadmap.weeks[idx] ?? state.roadmap.weeks[0];
  }, [state]);

  if (loading) {
    // Bare grey rectangles made the first paint look broken rather than busy.
    // Say what is being computed — it is also true.
    return (
      <div className="space-y-4">
        <Card className="flex items-center gap-3 p-5">
          <Loader2 className="h-4 w-4 animate-spin text-volt-300" />
          <div>
            <div className="text-[13.5px] font-semibold text-white">Recomputing your plan</div>
            <div className="text-[12px] text-mist-500">
              Scoring 25 roles, re-ranking your gaps and re-sequencing the roadmap.
            </div>
          </div>
        </Card>
        <Skeleton className="h-44 w-full" />
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (!state?.profile.onboarded) {
    return (
      <div className="mx-auto max-w-4xl space-y-4 pt-6">
        <Empty
          title="Nothing measured yet"
          body="MargDarshak works off evidence, so it needs something to read. Import a resume and a GitHub handle, load a fully-populated demo student, or run one of the problem statement's own examples."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link href="/onboarding" className="btn btn-primary">
                Build my profile <ArrowRight className="h-4 w-4" />
              </Link>
              <button onClick={() => void loadDemo()} disabled={busy === "demo"} className="btn btn-ghost">
                <PlayCircle className="h-4 w-4" />
                {busy === "demo" ? "Loading…" : "Load demo student"}
              </button>
            </div>
          }
        />
        <ScenarioRunner />
      </div>
    );
  }

  const { readiness, matches, gap, roadmap, profile, progress } = state;
  const target = state.targetRoleId ? resolveRole(state.profile, state.targetRoleId) : null;
  const targetMatch = matches.find((m) => m.roleId === state.targetRoleId);
  const verified = Object.values(profile.skills).filter((s) => s.verified).length;

  return (
    <div className="space-y-5">
      {state.diff && <PlanDiff diff={state.diff} />}

      {/* --------------------------------------------------- journey strip */}
      {target && targetMatch && gap && (
        <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-24 -top-24 h-56 w-56 rounded-full bg-aqua-500/10 blur-3xl" />
          <div className="relative flex flex-wrap items-start justify-between gap-5">
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-aqua-400">
                Your career journey
              </div>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-white">{target.title}</h2>
              <p className="mt-1.5 text-[13px] text-mist-400">
                {targetMatch.fit} fit · {targetMatch.readiness} readiness ·{" "}
                {roadmap
                  ? `${roadmap.horizon.weeks} weeks takes you to ${roadmap.horizon.stageAtEnd}`
                  : `${targetMatch.weeksToReady} weeks to entry-ready`}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Link href="/roadmap" className="btn btn-primary">
                Continue your plan <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/careers" className="btn btn-ghost">
                Change target
              </Link>
            </div>
          </div>

          {/* the stage ladder — where you are on the way, not a repeat of the advice */}
          <div className="relative mt-5 flex flex-wrap items-center gap-1.5">
            {gap.stages.map((st, i) => {
              const isNow = st.stage.id === gap.stageNow.id;
              return (
                <div key={st.stage.id} className="flex items-center gap-1.5">
                  <div
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5",
                      isNow
                        ? "border-volt-500/60 bg-volt-500/15"
                        : st.reached
                          ? "border-emerald-400/30 bg-emerald-400/[0.07]"
                          : "border-ink-600 bg-ink-850",
                    )}
                  >
                    <div
                      className={cn(
                        "text-[11.5px] font-semibold",
                        isNow ? "text-white" : st.reached ? "text-emerald-300" : "text-mist-500",
                      )}
                    >
                      {st.stage.label}
                    </div>
                    <div className="font-mono text-[9.5px] text-mist-600">
                      {st.reached ? "reached" : st.weeks > 0 ? `${st.weeks}w away` : "—"}
                    </div>
                  </div>
                  {i < gap.stages.length - 1 && (
                    <span className="text-[11px] text-mist-700">→</span>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* ------------------------------------------------- readiness hero */}
      <Card className="relative overflow-hidden p-6">
        <div className="absolute -right-20 -top-28 h-64 w-64 rounded-full bg-volt-500/10 blur-3xl" />
        <div className="relative grid gap-7 lg:grid-cols-[auto_1fr_auto] lg:items-center">
          <div className="order-2 flex items-center gap-5 lg:order-none">
            <Ring value={readiness.score} size={124} stroke={10} label={readiness.band} />
            <div className="hidden sm:block">
              <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-mist-500">
                Career Readiness
              </div>
              <div className="mt-1 max-w-[16rem] text-[13px] leading-relaxed text-mist-400">
                A weighted sum of five things you can act on. Unverified claims are discounted —
                deliberately.
              </div>
            </div>
          </div>

          <div className="order-3 grid gap-x-7 gap-y-3 sm:grid-cols-2 lg:order-none">
            {readiness.components.map((c) => (
              <div key={c.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <span className="text-[12.5px] font-medium text-mist-200">{c.label}</span>
                  <span className="font-mono text-[11px] text-mist-500">
                    {c.score}
                    <span className="text-mist-600"> ×{Math.round(c.weight * 100)}%</span>
                  </span>
                </div>
                <Meter
                  value={c.score}
                  tone={c.score >= 65 ? "good" : c.score >= 40 ? "volt" : c.score >= 20 ? "warn" : "bad"}
                />
              </div>
            ))}
          </div>

          <div className="order-1 w-full rounded-xl border border-volt-500/25 bg-volt-500/[0.07] p-4 lg:order-none lg:w-64 lg:max-w-xs">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-volt-300">
              <Lightbulb className="h-3.5 w-3.5" /> Next best action
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-mist-200">{readiness.nextBestAction}</p>
            <Link href="/roadmap" className="btn btn-primary mt-3 w-full !py-3 !text-[13px] lg:!py-2 lg:!text-[12px]">
              Open the plan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------ key stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <Stat
            label="Target role fit"
            value={target ? `${targetMatch?.fit ?? 0} / ${targetMatch?.readiness ?? 0}` : "—"}
            hint={target ? `${target.title} · fit vs readiness` : "No target set yet"}
            tone={(targetMatch?.fit ?? 0) >= 65 ? "good" : "warn"}
          />
        </Card>
        <Card className="p-5">
          <Stat
            label="Current stage"
            value={targetMatch?.stageLabel ?? "—"}
            hint={
              gap && roadmap
                ? `${roadmap.horizon.weeks}w takes you to ${roadmap.horizon.stageAtEnd}`
                : targetMatch
                  ? `~${targetMatch.weeksToReady}w to entry-ready`
                  : ""
            }
            tone={targetMatch && targetMatch.readiness >= 46 ? "good" : "warn"}
          />
        </Card>
        <Card className="p-5">
          <Stat
            label="Critical gaps"
            value={gap?.criticalCount ?? 0}
            hint={gap ? `${gap.gaps.length} total gaps · ${gap.totalHours}h to close` : ""}
            tone={(gap?.criticalCount ?? 0) > 3 ? "bad" : (gap?.criticalCount ?? 0) > 0 ? "warn" : "good"}
          />
        </Card>
        <Card className="p-5">
          <Stat
            label="Verified skills"
            value={`${verified}/${Object.keys(profile.skills).length}`}
            hint={verified === 0 ? "Take the assessment — self-report is discounted" : "Backed by adaptive assessment"}
            tone={verified > 6 ? "good" : verified > 0 ? "warn" : "bad"}
          />
        </Card>
      </div>

      {/* ------------------------------------------------------- mid grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* radar */}
        <Card className="p-5 lg:col-span-2">
          <SectionTitle
            eyebrow="Gap analysis"
            title={target ? `You vs the ${target.title} bar` : "You vs the bar"}
            sub="Dashed line is the entry-level hiring bar for each weighted requirement."
            right={
              <Link href="/careers" className="btn btn-ghost !py-1.5 !text-[12px]">
                Change target
              </Link>
            }
          />
          {radar.length ? (
            <SkillRadar data={radar} height={300} />
          ) : (
            <Empty title="No target role" body="Pick a target in Careers to see the comparison." />
          )}
        </Card>

        {/* this week */}
        <Card className="flex flex-col p-5">
          <SectionTitle
            eyebrow={roadmap ? `Week ${thisWeek?.week ?? 1} of ${roadmap.totalWeeks}` : "Plan"}
            title="This week"
            sub={thisWeek ? `${thisWeek.hours}h committed` : undefined}
          />
          {thisWeek ? (
            <div className="flex-1 space-y-2">
              {thisWeek.tasks.map((t) => {
                const done = progress.completedTasks.includes(t.id);
                return (
                  <button
                    key={t.id}
                    onClick={() => void toggle({ taskId: t.id, done: !done })}
                    className={cn(
                      "flex w-full items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
                      done
                        ? "border-emerald-400/30 bg-emerald-400/[0.07]"
                        : "border-ink-600 bg-ink-850 hover:border-volt-500/40",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border transition-colors",
                        done ? "border-emerald-400 bg-emerald-400" : "border-ink-500",
                      )}
                    >
                      {done && (
                        <svg viewBox="0 0 12 12" className="h-2.5 w-2.5 text-ink-950">
                          <path d="M2 6.2 4.6 8.8 10 3.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-[12.5px] leading-snug", done ? "text-mist-500 line-through" : "text-mist-200")}>
                        {t.label}
                      </span>
                      <span className="mt-1 flex items-center gap-2">
                        <Badge tone={t.kind === "build" ? "aqua" : t.kind === "prove" ? "good" : "neutral"}>
                          {t.kind}
                        </Badge>
                        <span className="font-mono text-[10.5px] text-mist-500">
                          <Clock className="mr-0.5 inline h-2.5 w-2.5" />
                          {t.hours}h
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <Empty title="No plan yet" body="Set a target role to generate your roadmap." />
          )}
          <Link href="/roadmap" className="btn btn-ghost mt-3 w-full !text-[12px]">
            Full roadmap <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      </div>

      {/* --------------------------------------------------- bottom grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <SectionTitle
            eyebrow="MargDarshak"
            title="Readiness over time"
            sub="Solid is what you've actually done. Dashed is where the plan takes you at 75% adherence."
          />
          <ProjectionChart history={progress.history} projection={state.projection} height={220} />
        </Card>

        <Card className="p-5">
          <SectionTitle eyebrow="Breadth" title="Skill profile by area" />
          {byCategory.length ? (
            <CategoryBars data={byCategory} height={240} />
          ) : (
            <Empty title="No skills yet" body="Import a resume to populate this." />
          )}
        </Card>
      </div>

      {/* -------------------------------------------------- matches + gaps */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle
            eyebrow="Career discovery"
            title="Your strongest matches"
            right={
              <Link href="/careers" className="btn btn-ghost !py-1.5 !text-[12px]">
                See all {matches.length}
              </Link>
            }
          />
          <div className="space-y-2">
            {matches.slice(0, 4).map((m) => {
              // Synthesised roles live on the profile, not in the built-in
              // table — resolve against both, and never assert non-null.
              const role = resolveRole(state.profile, m.roleId);
              if (!role) return null;
              const isTarget = m.roleId === state.targetRoleId;
              return (
                <Link
                  key={m.roleId}
                  href={`/careers/${m.roleId}`}
                  className={cn(
                    "block rounded-xl border p-3.5 transition-all hover:border-volt-500/50",
                    isTarget ? "border-volt-500/40 bg-volt-500/[0.06]" : "border-ink-600 bg-ink-850",
                  )}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-[13.5px] font-semibold text-white">{role.title}</span>
                        {isTarget && <Badge tone="volt">target</Badge>}
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-mist-500">
                        {m.stageLabel} · ₹{role.salary.entry[0]}–{role.salary.entry[1]} LPA entry
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-3 text-right">
                      <div>
                        <div className="font-mono text-lg font-semibold leading-none text-volt-300">{m.fit}</div>
                        <div className="text-[9.5px] uppercase tracking-wider text-mist-500">fit</div>
                      </div>
                      <div>
                        <div className="font-mono text-lg font-semibold leading-none text-aqua-400">{m.readiness}</div>
                        <div className="text-[9.5px] uppercase tracking-wider text-mist-500">ready</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-2.5 flex gap-1.5">
                    <Meter value={m.fit} tone="volt" />
                    <Meter value={m.readiness} tone={m.readiness >= 46 ? "good" : "warn"} />
                  </div>
                </Link>
              );
            })}
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle
            eyebrow="Return on hours"
            title="What to close first"
            sub="Ranked by importance × deficit × demand ÷ learning cost — not by gap size."
            right={
              <Link href="/roadmap" className="btn btn-ghost !py-1.5 !text-[12px]">
                Plan it
              </Link>
            }
          />
          {gap?.gaps.length ? (
            <div className="space-y-2.5">
              {gap.gaps.slice(0, 5).map((g) => (
                <div key={g.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {g.tier === "critical" ? (
                        <CircleAlert className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                      ) : g.verified ? (
                        <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      ) : (
                        <ShieldQuestion className="h-3.5 w-3.5 shrink-0 text-mist-500" />
                      )}
                      <span className="truncate text-[13px] font-medium text-mist-100">{g.name}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <Badge tone={g.tier === "critical" ? "bad" : g.tier === "important" ? "warn" : "neutral"}>
                        {g.tier}
                      </Badge>
                      <span className="font-mono text-[11px] text-mist-400">{g.hours}h</span>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Meter value={g.current} target={g.target} tone={g.tier === "critical" ? "bad" : "volt"} />
                    <span className="shrink-0 font-mono text-[10px] text-mist-500">
                      {g.current}→{g.target}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[11px] leading-snug text-mist-500">{g.why}</p>
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No gaps computed" body="Set a target role first." />
          )}
        </Card>
      </div>

      {gap?.transferable.length ? (
        <Card className="p-5">
          <SectionTitle
            eyebrow="Don't undersell"
            title="Transferable strengths this role doesn't ask for"
            sub="Skills outside the requirement vector that still widen the set of teams that will take you."
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {gap.transferable.map((t) => (
              <div key={t.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-mist-100">{t.name}</span>
                  <span className="font-mono text-[12px] text-emerald-300">{t.level}</span>
                </div>
                <p className="mt-1.5 text-[11.5px] leading-snug text-mist-500">{t.note}</p>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <ScenarioRunner compact />

      <div className="flex items-center justify-center gap-2 pt-2 text-[11px] text-mist-600">
        <Flame className="h-3 w-3" />
        <span>
          {progress.completedTasks.length} tasks and {progress.completedProjects.length} projects logged.
        </span>
        <TrendingUp className="ml-2 h-3 w-3" />
        <span>Every change here recomputes the whole plan, live.</span>
      </div>
    </div>
  );
}
