"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Filter, Search, Sparkles, Target, TrendingUp } from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, SectionTitle, Skeleton, cn } from "@/components/ui";
import { ROLE_BY_ID, ROLE_FAMILIES, SALARY_NOTE } from "@/lib/data/roles";

type SortKey = "match" | "demand" | "salary" | "speed";

export default function CareersPage() {
  const { state, loading, patchProfile } = useApp();
  const [q, setQ] = useState("");
  const [family, setFamily] = useState<string>("all");
  const [sort, setSort] = useState<SortKey>("match");

  const rows = useMemo(() => {
    if (!state) return [];
    const needle = q.trim().toLowerCase();
    const list = state.matches
      .map((m) => ({ m, role: ROLE_BY_ID.get(m.roleId)! }))
      .filter(({ role }) => {
        if (!role) return false;
        if (family !== "all" && role.family !== family) return false;
        if (!needle) return true;
        return (
          role.title.toLowerCase().includes(needle) ||
          role.altTitles.join(" ").toLowerCase().includes(needle) ||
          role.summary.toLowerCase().includes(needle) ||
          role.family.toLowerCase().includes(needle)
        );
      });

    const sorters: Record<SortKey, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      match: (a, b) => b.m.score - a.m.score,
      demand: (a, b) => b.role.demandIndex - a.role.demandIndex,
      salary: (a, b) => b.role.salary.entry[1] - a.role.salary.entry[1],
      speed: (a, b) => a.m.weeksToReady - b.m.weeksToReady,
    };
    return list.sort(sorters[sort]);
  }, [state, q, family, sort]);

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-44" />
        ))}
      </div>
    );
  }

  if (!state?.profile.onboarded) {
    return (
      <Empty
        title="Build a profile first"
        body="Role matching compares you against a weighted requirement vector — it needs something to compare."
        action={
          <Link href="/onboarding" className="btn btn-primary">
            Start <ArrowRight className="h-4 w-4" />
          </Link>
        }
      />
    );
  }

  const best = rows[0];

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Career discovery"
        title={`${state.matches.length} roles, scored against you`}
        sub="Skill fit (60%) + interest fit (25%) + market reality (15%), minus a penalty for hard blockers. Open any role to see exactly which skills moved the number."
      />

      {/* ---------------------------------------------------------- controls */}
      <Card className="flex flex-wrap items-center gap-3 p-3.5">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mist-500" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search roles, e.g. 'data', 'security', 'product'"
            className="input !pl-9"
          />
        </div>
        <div className="flex items-center gap-1.5">
          <Filter className="h-3.5 w-3.5 text-mist-500" />
          <select value={family} onChange={(e) => setFamily(e.target.value)} className="input !w-auto !py-2">
            <option value="all">All families</option>
            {ROLE_FAMILIES.map((f) => (
              <option key={f} value={f}>
                {f}
              </option>
            ))}
          </select>
        </div>
        <div className="flex rounded-lg border border-ink-600 bg-ink-900 p-0.5">
          {(
            [
              ["match", "Best fit"],
              ["speed", "Fastest"],
              ["demand", "Most hiring"],
              ["salary", "Top pay"],
            ] as [SortKey, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setSort(k)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-[11.5px] font-medium transition-colors",
                sort === k ? "bg-volt-500/20 text-volt-200" : "text-mist-500 hover:text-mist-200",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {/* ------------------------------------------------------ top pick */}
      {best && sort === "match" && !q && family === "all" && (
        <Card className="relative overflow-hidden p-6">
          <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-volt-500/12 blur-3xl" />
          <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <div className="mb-2 flex items-center gap-2">
                <Badge tone="volt">
                  <Sparkles className="h-3 w-3" /> Strongest match
                </Badge>
                {state.targetRoleId === best.m.roleId && <Badge tone="good">current target</Badge>}
              </div>
              <h3 className="text-2xl font-bold tracking-tight text-white">{best.role.title}</h3>
              <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-mist-300">{best.m.rationale}</p>
              <div className="mt-4 flex flex-wrap gap-3">
                {best.m.components.map((c) => (
                  <div key={c.label} className="rounded-lg border border-ink-600 bg-ink-850 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-mist-500">{c.label}</div>
                    <div className="font-mono text-[14px] font-semibold text-white">
                      {c.score}
                      <span className="ml-1 text-[10px] font-normal text-mist-500">×{Math.round(c.weight * 100)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="text-center">
                <div className="font-mono text-5xl font-bold leading-none text-white">{best.m.score}</div>
                <div className="mt-1 text-[11px] uppercase tracking-widest text-mist-500">match score</div>
              </div>
              <Link href={`/careers/${best.m.roleId}`} className="btn btn-primary w-full">
                Full breakdown <ArrowRight className="h-4 w-4" />
              </Link>
              {state.targetRoleId !== best.m.roleId && (
                <button
                  onClick={() => void patchProfile({ targetRoleId: best.m.roleId })}
                  className="btn btn-ghost w-full !text-[12px]"
                >
                  <Target className="h-3.5 w-3.5" /> Set as target
                </button>
              )}
            </div>
          </div>
        </Card>
      )}

      {/* ----------------------------------------------------------- grid */}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {rows.map(({ m, role }) => {
          const isTarget = state.targetRoleId === role.id;
          return (
            <Link
              key={role.id}
              href={`/careers/${role.id}`}
              className={cn(
                "glass glass-hover flex flex-col rounded-2xl p-5",
                isTarget && "!border-volt-500/50",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-mist-500">
                    {role.family}
                  </div>
                  <h3 className="mt-1 text-[15px] font-semibold leading-tight text-white">{role.title}</h3>
                </div>
                <div className="shrink-0 text-right">
                  <div
                    className={cn(
                      "font-mono text-2xl font-bold leading-none",
                      m.score >= 65 ? "text-emerald-300" : m.score >= 45 ? "text-volt-300" : "text-mist-400",
                    )}
                  >
                    {m.score}
                  </div>
                </div>
              </div>

              <Meter className="mt-3" value={m.score} tone={m.score >= 65 ? "good" : m.score >= 45 ? "volt" : "warn"} />

              <p className="mt-3 line-clamp-2 flex-1 text-[12.5px] leading-relaxed text-mist-400">{role.summary}</p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {isTarget && <Badge tone="volt">target</Badge>}
                <Badge tone="neutral">₹{role.salary.entry[0]}–{role.salary.entry[1]} LPA</Badge>
                <Badge tone={m.weeksToReady <= 14 ? "good" : m.weeksToReady <= 26 ? "warn" : "bad"}>
                  {m.weeksToReady}w out
                </Badge>
                {role.growth >= 20 && (
                  <Badge tone="aqua">
                    <TrendingUp className="h-3 w-3" />+{role.growth}%
                  </Badge>
                )}
              </div>

              {m.blockers.length > 0 && (
                <div className="mt-3 border-t border-ink-700 pt-2.5 text-[11px] leading-snug text-mist-500">
                  <span className="text-mist-400">Blocked by:</span>{" "}
                  {m.blockers.slice(0, 3).map((b) => b.name).join(", ")}
                </div>
              )}
            </Link>
          );
        })}
      </div>

      {rows.length === 0 && <Empty title="No roles match that filter" body="Try a broader search." />}

      <p className="pt-2 text-center text-[11px] text-mist-600">{SALARY_NOTE}</p>
    </div>
  );
}
