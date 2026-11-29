"use client";

import Link from "next/link";
import { use, useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Briefcase,
  CircleAlert,
  Clock,
  GitCompare,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, SectionTitle, Skeleton, Stat, cn } from "@/components/ui";
import { GapBars, SkillRadar } from "@/components/charts";
import { SALARY_NOTE, type Role } from "@/lib/data/roles";
import { SKILL_BY_ID } from "@/lib/data/skills";
import type { RoleMatch } from "@/lib/types";
import type { GapAnalysis } from "@/lib/ai/gap";
import type { ProjectIdea } from "@/lib/data/projects";

interface RoleData {
  role: Role;
  match: RoleMatch;
  gap: GapAnalysis;
  adjacent: { roleId: string; overlap: number; title: string; score: number }[];
  isTarget: boolean;
  projects: ProjectIdea[];
  comparison: {
    sharedGapHours: number;
    sharedGaps: string[];
    cheaper: string;
    deltaHours: number;
    aHours: number;
    bHours: number;
    bTitle: string;
  } | null;
  planSummary: { weeks: number; hours: number; phases: number; projects: number };
}

export default function RolePage({ params }: { params: Promise<{ roleId: string }> }) {
  const { roleId } = use(params);
  const { state, patchProfile, busy } = useApp();
  const [data, setData] = useState<RoleData | null>(null);
  const [compareWith, setCompareWith] = useState<string>("");

  const load = useCallback(async () => {
    const url = `/api/role?roleId=${encodeURIComponent(roleId)}${compareWith ? `&compareWith=${compareWith}` : ""}`;
    const res = await fetch(url, { cache: "no-store" });
    const json = await res.json();
    if (!json.error) setData(json);
  }, [roleId, compareWith]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Skeleton className="h-80" />
          <Skeleton className="h-80" />
        </div>
      </div>
    );
  }

  const { role, match, gap, adjacent, isTarget, projects, comparison, planSummary } = data;

  const radar = [...role.skills]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 9)
    .map((req) => ({
      skill: SKILL_BY_ID.get(req.skillId)?.name.split(" ").slice(0, 2).join(" ") ?? req.skillId,
      you: state?.profile.skills[req.skillId]?.level ?? 0,
      target: req.target,
    }));

  const gapBars = gap.gaps.slice(0, 8).map((g) => ({
    name: g.name.length > 18 ? `${g.name.slice(0, 17)}…` : g.name,
    priority: g.priority,
    hours: g.hours,
    tier: g.tier,
  }));

  return (
    <div className="space-y-5">
      <Link href="/careers" className="inline-flex items-center gap-1.5 text-[12.5px] text-mist-400 hover:text-white">
        <ArrowLeft className="h-3.5 w-3.5" /> All careers
      </Link>

      {/* -------------------------------------------------------- header */}
      <Card className="relative overflow-hidden p-6">
        <div className="absolute -right-20 -top-24 h-60 w-60 rounded-full bg-volt-500/10 blur-3xl" />
        <div className="relative grid gap-6 lg:grid-cols-[1fr_auto]">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{role.family}</Badge>
              <Badge
                tone={role.entryBarrier === "low" ? "good" : role.entryBarrier === "medium" ? "warn" : "bad"}
              >
                {role.entryBarrier} entry barrier
              </Badge>
              {isTarget && <Badge tone="volt">your target</Badge>}
            </div>
            <h1 className="text-[1.8rem] font-bold leading-tight tracking-tight text-white">{role.title}</h1>
            <p className="mt-1 text-[12.5px] text-mist-500">Also posted as: {role.altTitles.join(" · ")}</p>
            <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-mist-300">{role.summary}</p>

            <div className="mt-5 rounded-xl border border-volt-500/25 bg-volt-500/[0.06] p-4">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-volt-300">
                Why {match.fit} fit / {match.readiness} readiness
              </div>
              <p className="text-[13.5px] leading-relaxed text-mist-200">{match.rationale}</p>
            </div>
          </div>

          <div className="flex w-full flex-col items-center gap-3 lg:w-60">
            <div className="grid w-full grid-cols-2 gap-2">
              <div className="rounded-xl border border-volt-500/30 bg-volt-500/[0.07] py-3 text-center">
                <div className="font-mono text-3xl font-bold leading-none text-volt-300">{match.fit}</div>
                <div className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-mist-500">fit</div>
              </div>
              <div className="rounded-xl border border-aqua-500/30 bg-aqua-500/[0.07] py-3 text-center">
                <div className="font-mono text-3xl font-bold leading-none text-aqua-400">{match.readiness}</div>
                <div className="mt-1 text-[9.5px] uppercase tracking-[0.14em] text-mist-500">readiness</div>
              </div>
            </div>
            <div className="w-full rounded-lg border border-ink-600 bg-ink-850 px-3 py-2 text-center">
              <div className="text-[10px] uppercase tracking-wider text-mist-500">Current stage</div>
              <div className="text-[13px] font-semibold text-white">{match.stageLabel}</div>
              <div className="mt-0.5 font-mono text-[10px] text-mist-600">
                confidence {Math.round(match.confidence * 100)}%
                {match.blockerPenalty > 0 ? ` · blocker −${match.blockerPenalty}%` : ""}
              </div>
            </div>
            <button
              onClick={() => void patchProfile({ targetRoleId: role.id })}
              disabled={isTarget || busy === "profile"}
              className={cn("btn w-full", isTarget ? "btn-ghost" : "btn-primary")}
            >
              <Target className="h-4 w-4" />
              {isTarget ? "Current target" : "Set as my target"}
            </button>
            <Link href="/roadmap" className="btn btn-ghost w-full !text-[12px]">
              {planSummary.weeks}-week plan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </Card>

      {/* ------------------------------------------------------- numbers */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="p-4">
          <Stat
            label="Entry pay"
            value={`₹${role.salary.entry[0]}–${role.salary.entry[1]}L`}
            hint={`Mid ₹${role.salary.mid[0]}–${role.salary.mid[1]}L · Senior ₹${role.salary.senior[0]}–${role.salary.senior[1]}L`}
          />
        </Card>
        <Card className="p-4">
          <Stat label="Hiring volume" value={`${role.demandIndex}/100`} hint={`Openings +${role.growth}% YoY`} tone={role.demandIndex >= 75 ? "good" : "default"} />
        </Card>
        <Card className="p-4">
          <Stat label="Coverage" value={`${match.coverage}%`} hint="Weighted requirement attainment" tone={match.coverage >= 60 ? "good" : "warn"} />
        </Card>
        <Card className="p-4">
          <Stat
            label="Time to ready"
            value={`${match.weeksToReady}w`}
            hint={`~${match.hoursToReady}h at ${state?.profile.hoursPerWeek ?? 10}h/week`}
            tone={match.weeksToReady <= 16 ? "good" : "warn"}
          />
        </Card>
        <Card className="p-4">
          <Stat label="Remote-friendly" value={`${role.remoteFriendly}/100`} hint={role.hiresFrom[0]} />
        </Card>
      </div>

      {/* -------------------------------------------------- score anatomy */}
      <Card className="p-5">
        <SectionTitle
          eyebrow="Explainability"
          title="Anatomy of the fit score"
          sub="Four weighted terms decide whether this is the right direction for you — independent of how far along you are. Readiness is measured separately below, so being early never gets mistaken for being wrong."
        />
        <div className="grid gap-4 lg:grid-cols-3">
          {match.components.map((c) => (
            <div key={c.label} className="rounded-xl border border-ink-600 bg-ink-850 p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-[13px] font-semibold text-white">{c.label}</span>
                <span className="font-mono text-[11px] text-mist-500">weight {Math.round(c.weight * 100)}%</span>
              </div>
              <div className="mt-2 flex items-end gap-2">
                <span className="font-mono text-2xl font-semibold text-white">{c.score}</span>
                <span className="mb-1 text-[11px] text-mist-500">
                  contributes {(c.score * c.weight).toFixed(1)} pts
                </span>
              </div>
              <Meter className="mt-2" value={c.score} tone={c.score >= 60 ? "good" : "volt"} />
            </div>
          ))}
        </div>

        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <Zap className="h-3.5 w-3.5" /> Clearing the bar
            </div>
            {match.strengths.length ? (
              <div className="space-y-1.5">
                {match.strengths.map((s) => (
                  <div key={s.skillId} className="flex items-center gap-3 rounded-lg border border-ink-600 bg-ink-850 px-3 py-2">
                    <span className="flex-1 truncate text-[12.5px] text-mist-100">{s.name}</span>
                    <span className="font-mono text-[11px] text-emerald-300">
                      {s.level}/{s.target}
                    </span>
                    <span className="w-14 text-right font-mono text-[10.5px] text-mist-500">
                      +{s.contribution}pt
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-[12.5px] text-mist-500">Nothing clears the entry bar yet.</p>
            )}
          </div>

          <div>
            <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-rose-300">
              <CircleAlert className="h-3.5 w-3.5" /> Holding you back
            </div>
            <div className="space-y-1.5">
              {match.blockers.map((s) => (
                <div key={s.skillId} className="flex items-center gap-3 rounded-lg border border-ink-600 bg-ink-850 px-3 py-2">
                  <span className="flex-1 truncate text-[12.5px] text-mist-100">{s.name}</span>
                  <span className="font-mono text-[11px] text-rose-300">
                    {s.level}/{s.target}
                  </span>
                  <span className="w-14 text-right font-mono text-[10.5px] text-mist-500">w{s.weight}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* --------------------------------------------------- stage ladder */}
      <Card className="p-5">
        <SectionTitle
          eyebrow="The honest timeline"
          title="You don't arrive all at once"
          sub="Each stage unlocks a different kind of opportunity. Aim at the next threshold, not the finish line — that's what makes a long path survivable."
        />
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {gap.stages.map((s) => {
            const isNow = s.stage.id === gap.stageNow.id;
            const within = !s.reached && s.weeks > 0 && s.weeks <= (state?.profile.horizonWeeks ?? 16);
            return (
              <div
                key={s.stage.id}
                className={cn(
                  "rounded-xl border p-3.5",
                  s.reached
                    ? "border-emerald-400/35 bg-emerald-400/[0.06]"
                    : within
                      ? "border-volt-500/45 bg-volt-500/[0.07]"
                      : "border-ink-600 bg-ink-850",
                )}
              >
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.stage.color }} />
                  <span className="text-[12.5px] font-semibold text-white">{s.stage.label}</span>
                </div>
                <div className="mt-1.5 font-mono text-[11px] text-mist-400">
                  {s.reached ? (
                    <span className="text-emerald-300">reached</span>
                  ) : s.weeks > 0 ? (
                    <>
                      {s.weeks}w · {s.hours}h
                    </>
                  ) : (
                    <span className="text-mist-600">beyond this role&apos;s vector</span>
                  )}
                </div>
                {isNow && (
                  <div className="mt-1.5">
                    <Badge tone="volt">you are here</Badge>
                  </div>
                )}
                {within && !s.reached && (
                  <div className="mt-1.5">
                    <Badge tone="good">within your horizon</Badge>
                  </div>
                )}
                <p className="mt-2 text-[10.5px] leading-snug text-mist-500">{s.stage.unlocks}</p>
              </div>
            );
          })}
        </div>
      </Card>

      {/* --------------------------------------------- existing foundation */}
      {gap.existing.length > 0 && (
        <Card className="p-5">
          <SectionTitle
            eyebrow="Give yourself credit"
            title="What you already have for this role"
            sub="Partial progress is still progress — and it's counted in your readiness score."
          />
          <p
            className="mb-4 text-[13.5px] leading-relaxed text-mist-300"
            dangerouslySetInnerHTML={{
              __html: gap.foundationSummary.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>'),
            }}
          />
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {gap.existing.map((e) => (
              <div key={e.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12.5px] font-medium text-mist-100">{e.name}</span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {e.verified && <Badge tone="good">verified</Badge>}
                    <span className="font-mono text-[11px] text-mist-400">
                      {e.level}/{e.target}
                    </span>
                  </div>
                </div>
                <Meter className="mt-2" value={e.attainment * 100} tone={e.attainment >= 0.9 ? "good" : "volt"} />
                <div className="mt-1 text-right font-mono text-[10px] text-mist-600">
                  {Math.round(e.attainment * 100)}% of the bar
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* ------------------------------------------------------- visuals */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle eyebrow="Requirement vector" title="You vs the hiring bar" />
          <SkillRadar data={radar} height={300} />
        </Card>
        <Card className="p-5">
          <SectionTitle
            eyebrow="Priority"
            title="Return on hours, by gap"
            sub="Importance × deficit × demand × unlock-factor ÷ learning cost."
          />
          {gapBars.length ? <GapBars data={gapBars} height={300} /> : <Empty title="No gaps" body="You meet every requirement." />}
        </Card>
      </div>

      {/* ---------------------------------------------------- gap detail */}
      <Card className="p-5">
        <SectionTitle
          eyebrow={`${gap.gaps.length} gaps · ${gap.totalHours} hours`}
          title="Everything standing between you and this role"
          sub="Sorted by return on hours, with prerequisite blockers made explicit."
        />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-ink-700 text-[10px] uppercase tracking-wider text-mist-500">
                <th className="pb-2 pr-3 font-semibold">Skill</th>
                <th className="pb-2 pr-3 font-semibold">Now → Target</th>
                <th className="pb-2 pr-3 font-semibold">Hours</th>
                <th className="pb-2 pr-3 font-semibold">Tier</th>
                <th className="pb-2 font-semibold">Why it matters</th>
              </tr>
            </thead>
            <tbody>
              {gap.gaps.map((g) => (
                <tr key={g.skillId} className="border-b border-ink-800/60 last:border-0">
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[12.5px] font-medium text-mist-100">{g.name}</span>
                      {g.verified && <Badge tone="good">verified</Badge>}
                    </div>
                    {g.blockedBy.length > 0 && (
                      <div className="mt-0.5 text-[10.5px] text-amber-300/80">
                        needs {g.blockedBy.map((b) => SKILL_BY_ID.get(b)?.name ?? b).join(", ")} first
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 pr-3">
                    <div className="flex items-center gap-2">
                      <div className="w-20">
                        <Meter value={g.current} target={g.target} tone={g.tier === "critical" ? "bad" : "volt"} />
                      </div>
                      <span className="font-mono text-[11px] text-mist-400">
                        {g.current}→{g.target}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 pr-3 font-mono text-[12px] text-mist-200">{g.hours}h</td>
                  <td className="py-2.5 pr-3">
                    <Badge tone={g.tier === "critical" ? "bad" : g.tier === "important" ? "warn" : "neutral"}>
                      {g.tier}
                    </Badge>
                  </td>
                  <td className="py-2.5 text-[11.5px] leading-snug text-mist-500">{g.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* -------------------------------------------------- day + compare */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionTitle eyebrow="Reality" title="A day in this job" sub="Interviewers probe the actual work. Know what it is." />
          <ul className="space-y-2">
            {role.dayInLife.map((d) => (
              <li key={d} className="flex gap-2.5 rounded-lg border border-ink-600 bg-ink-850 px-3 py-2.5 text-[13px] text-mist-200">
                <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mist-500" />
                {d}
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-start gap-2 text-[12px] text-mist-400">
            <Users className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mist-500" />
            <span>Who hires: {role.hiresFrom.join(" · ")}</span>
          </div>
          <div className="mt-2 flex items-start gap-2 text-[12px] text-mist-400">
            <Banknote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mist-500" />
            <span>{SALARY_NOTE}</span>
          </div>
        </Card>

        <Card className="p-5">
          <SectionTitle
            eyebrow="Adjacent paths"
            title="Roles with the same skill DNA"
            sub="A pivot is cheap when overlap is high. Below ~45% you're effectively restarting."
          />
          <div className="space-y-2">
            {adjacent.map((a) => (
              <div key={a.roleId} className="flex items-center gap-3 rounded-xl border border-ink-600 bg-ink-850 p-3">
                <Link href={`/careers/${a.roleId}`} className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium text-mist-100 hover:text-white">{a.title}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="w-24">
                      <Meter value={a.overlap} tone={a.overlap >= 55 ? "good" : "volt"} />
                    </div>
                    <span className="font-mono text-[10.5px] text-mist-500">{a.overlap}% overlap</span>
                  </div>
                </Link>
                <div className="shrink-0 text-right">
                  <div className="font-mono text-[14px] font-semibold text-white">{a.score}</div>
                  <div className="text-[9.5px] uppercase tracking-wider text-mist-600">match</div>
                </div>
                <button
                  onClick={() => setCompareWith(compareWith === a.roleId ? "" : a.roleId)}
                  className={cn(
                    "btn !px-2 !py-1.5",
                    compareWith === a.roleId ? "btn-primary" : "btn-ghost",
                  )}
                  title="Compare hours"
                >
                  <GitCompare className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          {comparison && (
            <div className="mt-4 rounded-xl border border-aqua-500/30 bg-aqua-500/[0.06] p-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-aqua-400">
                Pivot cost
              </div>
              <p className="mt-1.5 text-[13px] leading-relaxed text-mist-200">
                <strong className="text-white">{role.title}: {comparison.aHours}h.</strong>{" "}
                <strong className="text-white">{comparison.bTitle}: {comparison.bHours}h.</strong>{" "}
                {comparison.cheaper === role.id
                  ? `Staying here is ${comparison.deltaHours}h cheaper.`
                  : `${comparison.bTitle} is ${comparison.deltaHours}h cheaper from where you stand.`}
              </p>
              {comparison.sharedGaps.length > 0 && (
                <p className="mt-2 text-[12px] text-mist-400">
                  {comparison.sharedGapHours}h of the work is shared: {comparison.sharedGaps.slice(0, 6).join(", ")}.
                </p>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* ------------------------------------------------------ projects */}
      {projects.length > 0 && (
        <Card className="p-5">
          <SectionTitle
            eyebrow="Proof of work"
            title={`Projects that signal "${role.title}"`}
            sub="Your roadmap picks a subset of these by set-cover. These are everything in the catalogue tagged to this role."
          />
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((p) => (
              <div key={p.id} className="rounded-xl border border-ink-600 bg-ink-850 p-4">
                <div className="flex items-start justify-between gap-2">
                  <h4 className="text-[13.5px] font-semibold leading-snug text-white">{p.title}</h4>
                  <Badge tone={p.level === "advanced" ? "bad" : p.level === "intermediate" ? "warn" : "good"}>
                    {p.level}
                  </Badge>
                </div>
                <p className="mt-2 text-[12px] leading-relaxed text-mist-400">{p.summary}</p>
                <div className="mt-3 flex items-center gap-2 text-[10.5px] text-mist-500">
                  <Briefcase className="h-3 w-3" /> ~{p.hours}h
                  <TrendingUp className="ml-1 h-3 w-3" /> value {p.portfolioValue}/5
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
