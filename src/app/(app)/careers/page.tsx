"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { ArrowRight, Compass, Filter, Map, Search, Sparkles, Target, TrendingUp } from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, SectionTitle, Skeleton, cn } from "@/components/ui";
import { QuadrantMap } from "@/components/charts";
import { RoleSynthesizer } from "@/components/RoleSynthesizer";
import { ROLE_FAMILIES, SALARY_NOTE } from "@/lib/data/roles";
import { resolveRole } from "@/lib/roleRegistry";
import { QUADRANT_META, type Quadrant } from "@/lib/ai/match";

type SortKey = "score" | "fit" | "readiness" | "speed" | "salary";

const QUADRANT_ORDER: Quadrant[] = ["pursue-now", "build-toward", "quick-win", "not-for-you"];

export default function CareersPage() {
  const { state, loading, patchProfile } = useApp();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [family, setFamily] = useState("all");
  const [sort, setSort] = useState<SortKey>("score");
  const [view, setView] = useState<"map" | "list">("map");

  const rows = useMemo(() => {
    if (!state) return [];
    const needle = q.trim().toLowerCase();
    const list = state.matches
      .map((m) => ({ m, role: resolveRole(state.profile, m.roleId)! }))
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
      score: (a, b) => b.m.score - a.m.score,
      fit: (a, b) => b.m.fit - a.m.fit,
      readiness: (a, b) => b.m.readiness - a.m.readiness,
      speed: (a, b) => a.m.weeksToReady - b.m.weeksToReady,
      salary: (a, b) => b.role.salary.entry[1] - a.role.salary.entry[1],
    };
    return list.sort(sorters[sort]);
  }, [state, q, family, sort]);

  const mapData = useMemo(
    () =>
      (state?.matches ?? []).map((m) => ({
        roleId: m.roleId,
        title: (state ? resolveRole(state.profile, m.roleId) : undefined)?.title ?? m.roleId,
        fit: m.fit,
        readiness: m.readiness,
        quadrant: m.quadrant,
        isTarget: m.roleId === state?.targetRoleId,
        weeks: m.weeksToReady,
      })),
    [state],
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-96" />
        <div className="grid gap-4 md:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-44" />
          ))}
        </div>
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

  const best = state.matches[0];
  const byQuadrant = QUADRANT_ORDER.map((qd) => ({
    quadrant: qd,
    meta: QUADRANT_META[qd],
    roles: state.matches.filter((m) => m.quadrant === qd),
  })).filter((g) => g.roles.length > 0);

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="Career discovery"
        title={`${state.matches.length} roles, on two axes`}
        sub="A single match score hides the thing that matters most to a student: a role can be exactly right for you and still be far away. So we score fit and readiness separately — being early is not the same as being wrong."
        right={
          <div className="flex rounded-lg border border-ink-600 bg-ink-900 p-0.5">
            {(["map", "list"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[11.5px] font-medium capitalize transition-colors",
                  view === v ? "bg-volt-500/20 text-volt-200" : "text-mist-500 hover:text-mist-200",
                )}
              >
                {v === "map" ? <Map className="h-3.5 w-3.5" /> : <Filter className="h-3.5 w-3.5" />}
                {v}
              </button>
            ))}
          </div>
        }
      />

      <RoleSynthesizer />

      {/* ------------------------------------------------------------- map */}
      {view === "map" && (
        <>
          <Card className="p-5">
            {best && (
              <p className="mb-3 text-[13.5px] leading-relaxed text-mist-200">
                <strong className="text-white">
                  {resolveRole(state.profile, best.roleId)?.title}
                </strong>{" "}
                is your strongest overall at {best.fit} fit / {best.readiness} readiness
                {state.matches.filter((m) => m.quadrant === "pursue-now").length > 0 && (
                  <>
                    {" "}— and {state.matches.filter((m) => m.quadrant === "pursue-now").length} role
                    {state.matches.filter((m) => m.quadrant === "pursue-now").length === 1 ? " sits" : "s sit"} in
                    &ldquo;pursue now&rdquo;, meaning you&apos;re close enough to apply
                  </>
                )}
                . The highlighted ring is your current target.
              </p>
            )}
            <QuadrantMap data={mapData} height={430} onSelect={(id) => router.push(`/careers/${id}`)} />
            <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {QUADRANT_ORDER.map((qd) => {
                const meta = QUADRANT_META[qd];
                const count = state.matches.filter((m) => m.quadrant === qd).length;
                return (
                  <div key={qd} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                      <span className="text-[12.5px] font-semibold text-white">{meta.label}</span>
                      <span className="ml-auto font-mono text-[11px] text-mist-500">{count}</span>
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-mist-500">{meta.blurb}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* quadrant groups */}
          {byQuadrant.map(({ quadrant, meta, roles }) => (
            <div key={quadrant}>
              <div className="mb-2 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} />
                <h3 className="text-[13.5px] font-semibold text-white">{meta.label}</h3>
                <span className="text-[11.5px] text-mist-500">{meta.blurb}</span>
              </div>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {roles.slice(0, quadrant === "not-for-you" ? 3 : 9).map((m) => (
                  <RoleCard key={m.roleId} m={m} targetId={state.targetRoleId} profile={state.profile} />
                ))}
              </div>
            </div>
          ))}
        </>
      )}

      {/* ------------------------------------------------------------ list */}
      {view === "list" && (
        <>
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
            <select value={family} onChange={(e) => setFamily(e.target.value)} className="input !w-auto !py-2">
              <option value="all">All families</option>
              {ROLE_FAMILIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
            <div className="flex rounded-lg border border-ink-600 bg-ink-900 p-0.5">
              {(
                [
                  ["score", "Overall"],
                  ["fit", "Best fit"],
                  ["readiness", "Most ready"],
                  ["speed", "Fastest"],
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

          {best && sort === "score" && !q && family === "all" && (
            <Card className="relative overflow-hidden p-6">
              <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-volt-500/12 blur-3xl" />
              <div className="relative grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
                <div>
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <Badge tone="volt">
                      <Sparkles className="h-3 w-3" /> Strongest overall
                    </Badge>
                    <Badge tone="neutral">{QUADRANT_META[best.quadrant].label}</Badge>
                    {state.targetRoleId === best.roleId && <Badge tone="good">current target</Badge>}
                  </div>
                  <h3 className="text-2xl font-bold tracking-tight text-white">
                    {resolveRole(state.profile, best.roleId)?.title ?? best.roleId}
                  </h3>
                  <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-mist-300">{best.rationale}</p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    {best.components.map((c) => (
                      <div key={c.label} className="rounded-lg border border-ink-600 bg-ink-850 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-mist-500">{c.label}</div>
                        <div className="font-mono text-[14px] font-semibold text-white">
                          {c.score}
                          <span className="ml-1 text-[10px] font-normal text-mist-500">
                            ×{Math.round(c.weight * 100)}%
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-center gap-3">
                  <div className="flex gap-5 text-center">
                    <div>
                      <div className="font-mono text-4xl font-bold leading-none text-volt-300">{best.fit}</div>
                      <div className="mt-1 text-[10px] uppercase tracking-widest text-mist-500">fit</div>
                    </div>
                    <div>
                      <div className="font-mono text-4xl font-bold leading-none text-aqua-400">{best.readiness}</div>
                      <div className="mt-1 text-[10px] uppercase tracking-widest text-mist-500">ready</div>
                    </div>
                  </div>
                  <Link href={`/careers/${best.roleId}`} className="btn btn-primary w-full">
                    Full breakdown <ArrowRight className="h-4 w-4" />
                  </Link>
                  {state.targetRoleId !== best.roleId && (
                    <button
                      onClick={() => void patchProfile({ targetRoleId: best.roleId })}
                      className="btn btn-ghost w-full !text-[12px]"
                    >
                      <Target className="h-3.5 w-3.5" /> Set as target
                    </button>
                  )}
                </div>
              </div>
            </Card>
          )}

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {rows.map(({ m }) => (
              <RoleCard key={m.roleId} m={m} targetId={state.targetRoleId} profile={state.profile} />
            ))}
          </div>
          {rows.length === 0 && <Empty title="No roles match that filter" body="Try a broader search." />}
        </>
      )}

      <p className="pt-2 text-center text-[11px] text-mist-600">{SALARY_NOTE}</p>
    </div>
  );
}

function RoleCard({
  m,
  targetId,
  profile,
}: {
  m: import("@/lib/types").RoleMatch;
  targetId: string | null;
  profile: import("@/lib/types").Profile;
}) {
  const role = resolveRole(profile, m.roleId);
  if (!role) return null;
  const isTarget = targetId === m.roleId;

  return (
    <Link
      href={`/careers/${m.roleId}`}
      className={cn("glass glass-hover flex flex-col rounded-2xl p-5", isTarget && "!border-volt-500/50")}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-mist-500">{role.family}</div>
          <h3 className="mt-1 text-[15px] font-semibold leading-tight text-white">{role.title}</h3>
        </div>
        <Badge tone="neutral" className="shrink-0">
          <Compass className="h-3 w-3" />
          {m.stageLabel}
        </Badge>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-3">
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-[10px] uppercase tracking-wider text-mist-500">Fit</span>
            <span className="font-mono text-[13px] font-semibold text-volt-300">{m.fit}</span>
          </div>
          <Meter value={m.fit} tone={m.fit >= 70 ? "good" : m.fit >= 45 ? "volt" : "warn"} />
        </div>
        <div>
          <div className="mb-1 flex items-baseline justify-between">
            <span className="text-[10px] uppercase tracking-wider text-mist-500">Readiness</span>
            <span className="font-mono text-[13px] font-semibold text-aqua-400">{m.readiness}</span>
          </div>
          <Meter value={m.readiness} tone={m.readiness >= 65 ? "good" : m.readiness >= 35 ? "volt" : "warn"} />
        </div>
      </div>

      <p className="mt-3 line-clamp-2 flex-1 text-[12.5px] leading-relaxed text-mist-400">{role.summary}</p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {isTarget && <Badge tone="volt">target</Badge>}
        <Badge tone="neutral">
          ₹{role.salary.entry[0]}–{role.salary.entry[1]} LPA
        </Badge>
        <Badge tone={m.weeksToReady <= 14 ? "good" : m.weeksToReady <= 30 ? "warn" : "bad"}>
          {m.weeksToReady}w to entry
        </Badge>
        {role.growth >= 20 && (
          <Badge tone="aqua">
            <TrendingUp className="h-3 w-3" />+{role.growth}%
          </Badge>
        )}
      </div>
    </Link>
  );
}
