"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Sparkles, Target, Trash2, Wand2 } from "lucide-react";
import { useApp } from "./providers";
import { Badge, Card, Meter, cn } from "./ui";
import type { RoleMatch, SkillGap } from "@/lib/types";
import type { Role } from "@/lib/data/roles";

interface SynthResult {
  role: Role & {
    synthesized: true;
    source: "llm" | "vector-blend";
    query: string;
    anchors: { roleId: string; title: string; similarity: number }[];
    note: string;
  };
  match: RoleMatch;
  gap: {
    coverage: number;
    criticalCount: number;
    totalHours: number;
    topGaps: SkillGap[];
    stageNow: { label: string };
  };
  generatedBy: string;
}

const EXAMPLES = [
  "ML engineer for climate and satellite data",
  "Quantitative developer at a trading firm",
  "Robotics perception engineer",
  "Developer advocate for a dev-tools startup",
  "Bioinformatics data scientist",
];

export function RoleSynthesizer() {
  const { state, refresh, patchProfile } = useApp();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SynthResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const custom = state?.profile.customRoles ?? [];

  async function run(q?: string) {
    const text = (q ?? query).trim();
    if (text.length < 3) return;
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/synthesize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query: text }),
      });
      const json = await res.json();
      if (json.ok) {
        setResult(json);
        await refresh();
      } else {
        setError(json.error ?? "Couldn't generate that role.");
      }
    } catch {
      setError("Request failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  async function remove(roleId: string) {
    await fetch(`/api/synthesize?roleId=${encodeURIComponent(roleId)}`, { method: "DELETE" });
    if (result?.role.id === roleId) setResult(null);
    await refresh();
  }

  return (
    <Card className="relative overflow-hidden p-5">
      <div className="absolute -right-20 -top-24 h-56 w-56 rounded-full bg-aqua-500/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-start gap-3">
          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-aqua-500 to-volt-500">
            <Wand2 className="h-4 w-4 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold text-white">
              Your career isn&apos;t in our list of {state?.matches.length ?? 24}? Describe it.
            </h3>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mist-400">
              Generative AI builds a brand-new role profile — a weighted requirement vector drawn
              from our 145-skill taxonomy — and then the same deterministic engine scores you
              against it. The AI extends the graph; the engine does the reasoning.
            </p>
          </div>
        </div>

        <div className="mt-4 flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void run()}
            placeholder="e.g. machine learning engineer for climate and satellite data"
            className="input"
            disabled={busy}
          />
          <button onClick={() => void run()} disabled={busy || query.trim().length < 3} className="btn btn-primary shrink-0">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {busy ? "Building…" : "Generate"}
          </button>
        </div>

        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => {
                setQuery(ex);
                void run(ex);
              }}
              disabled={busy}
              className="chip transition-colors hover:border-aqua-500/50 hover:text-white"
            >
              {ex}
            </button>
          ))}
        </div>

        {error && (
          <div className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/[0.07] p-3 text-[12.5px] text-rose-300">
            {error}
          </div>
        )}

        {/* previously generated */}
        {custom.length > 0 && !result && (
          <div className="mt-4 border-t border-ink-700 pt-3">
            <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-mist-500">
              Your generated roles
            </div>
            <div className="flex flex-wrap gap-2">
              {custom.map((r) => {
                const m = state?.matches.find((x) => x.roleId === r.id);
                return (
                  <div key={r.id} className="flex items-center gap-2 rounded-lg border border-aqua-500/30 bg-aqua-500/[0.06] py-1.5 pl-3 pr-1.5">
                    <Link href={`/careers/${r.id}`} className="text-[12.5px] font-medium text-mist-100 hover:text-white">
                      {r.title}
                    </Link>
                    {m && (
                      <span className="font-mono text-[10.5px] text-mist-500">
                        {m.fit}/{m.readiness}
                      </span>
                    )}
                    <button
                      onClick={() => void remove(r.id)}
                      className="rounded p-1 text-mist-600 transition-colors hover:bg-ink-800 hover:text-rose-300"
                      title="Remove"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* result */}
        {result && (
          <div className="mt-4 space-y-3 border-t border-ink-700 pt-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  <Badge tone="aqua">
                    <Sparkles className="h-3 w-3" />
                    {result.generatedBy === "llm" ? "AI-generated role" : "vector-blended role"}
                  </Badge>
                  <Badge tone="neutral">{result.role.family}</Badge>
                  <Badge tone={result.role.entryBarrier === "high" ? "bad" : result.role.entryBarrier === "medium" ? "warn" : "good"}>
                    {result.role.entryBarrier} barrier
                  </Badge>
                </div>
                <h4 className="text-xl font-bold tracking-tight text-white">{result.role.title}</h4>
                <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mist-300">{result.role.summary}</p>
              </div>
              <div className="flex shrink-0 gap-4 text-center">
                <div>
                  <div className="font-mono text-2xl font-bold leading-none text-volt-300">{result.match.fit}</div>
                  <div className="mt-0.5 text-[9.5px] uppercase tracking-widest text-mist-500">fit</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold leading-none text-aqua-400">{result.match.readiness}</div>
                  <div className="mt-0.5 text-[9.5px] uppercase tracking-widest text-mist-500">ready</div>
                </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Entry pay", `₹${result.role.salary.entry[0]}–${result.role.salary.entry[1]}L`],
                ["Demand", `${result.role.demandIndex}/100`],
                ["Stage", result.gap.stageNow.label],
                ["To entry-ready", `${result.match.weeksToReady}w`],
              ].map(([l, v]) => (
                <div key={l} className="rounded-lg border border-ink-600 bg-ink-850 px-3 py-2">
                  <div className="text-[9.5px] uppercase tracking-wider text-mist-500">{l}</div>
                  <div className="font-mono text-[14px] font-semibold text-white">{v}</div>
                </div>
              ))}
            </div>

            <div>
              <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-mist-500">
                Generated requirement vector · {result.role.skills.length} skills, all validated against our taxonomy
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {result.role.skills.slice(0, 10).map((s) => {
                  const level = state?.profile.skills[s.skillId]?.level ?? 0;
                  return (
                    <div key={s.skillId} className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-900 px-2.5 py-1.5">
                      <span className="min-w-0 flex-1 truncate text-[11.5px] text-mist-200">{s.skillId}</span>
                      <span className="shrink-0 font-mono text-[10px] text-mist-500">w{s.weight}</span>
                      <div className="w-14 shrink-0">
                        <Meter value={(level / s.target) * 100} tone={level >= s.target ? "good" : "volt"} />
                      </div>
                      <span className="w-11 shrink-0 text-right font-mono text-[10px] text-mist-500">
                        {level}/{s.target}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {result.role.anchors.length > 0 && (
              <p className="text-[11.5px] text-mist-500">
                Anchored against{" "}
                {result.role.anchors.map((a) => `${a.title} (${a.similarity}% similar)`).join(", ")}.
              </p>
            )}
            <p className="text-[11px] italic leading-relaxed text-mist-600">{result.role.note}</p>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                onClick={() => void patchProfile({ targetRoleId: result.role.id })}
                disabled={state?.targetRoleId === result.role.id}
                className={cn("btn", state?.targetRoleId === result.role.id ? "btn-ghost" : "btn-primary")}
              >
                <Target className="h-4 w-4" />
                {state?.targetRoleId === result.role.id ? "This is your target" : "Set as my target"}
              </button>
              <Link href={`/careers/${result.role.id}`} className="btn btn-ghost">
                Full breakdown & roadmap <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
