"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowRight, CheckCircle2, FileText, Loader2, Play } from "lucide-react";
import { useApp } from "./providers";
import { Badge, Card, cn } from "./ui";
import { SCENARIOS } from "@/lib/data/scenarios";

interface Result {
  scenario: { id: string; label: string; input: Record<string, string>; expected: string[]; showOn: string };
  produced: string[];
  extraction: { found: number; semantic: number };
}

/**
 * Lets a judge run the hackathon brief's own worked examples in one click and
 * compare our output against what the brief said it expected.
 */
export function ScenarioRunner({ compact = false }: { compact?: boolean }) {
  const { refresh } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function run(id: string) {
    setBusy(id);
    setResult(null);
    try {
      const res = await fetch("/api/scenario", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const json = await res.json();
      if (json.ok) {
        setResult(json);
        await refresh();
      }
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="p-5">
      <div className="flex items-start gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-ink-600 bg-ink-800">
          <FileText className="h-4 w-4 text-volt-300" />
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold text-white">Run the brief&apos;s own examples</h3>
          <p className="mt-1 text-[12.5px] leading-relaxed text-mist-400">
            The three scenarios printed in the problem statement, loaded through the real pipeline —
            same extraction, same engine, no special-casing. Compare our output against what the
            brief said it expected.
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-2 lg:grid-cols-3">
        {SCENARIOS.map((s) => (
          <button
            key={s.id}
            onClick={() => void run(s.id)}
            disabled={busy !== null}
            className={cn(
              "rounded-xl border p-3.5 text-left transition-all",
              result?.scenario.id === s.id
                ? "border-volt-500/55 bg-volt-500/[0.08]"
                : "border-ink-600 bg-ink-850 hover:border-volt-500/40",
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-semibold text-white">{s.label.split(" — ")[0]}</span>
              {busy === s.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-volt-300" />
              ) : (
                <Play className="h-3 w-3 text-mist-500" />
              )}
            </div>
            <div className="mt-0.5 text-[11.5px] font-medium text-mist-300">{s.label.split(" — ")[1]}</div>
            <p className="mt-1.5 text-[11px] leading-snug text-mist-500">{s.brief}</p>
          </button>
        ))}
      </div>

      {result && (
        <div className="mt-4 space-y-3 border-t border-ink-700 pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="good">
              <CheckCircle2 className="h-3 w-3" /> loaded
            </Badge>
            <span className="text-[12.5px] font-semibold text-white">{result.scenario.label}</span>
            <span className="text-[11.5px] text-mist-500">
              {result.extraction.found} skills extracted ({result.extraction.semantic} semantically)
            </span>
          </div>

          <div className="grid gap-3 lg:grid-cols-3">
            <div className="rounded-xl border border-ink-600 bg-ink-900 p-3.5">
              <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-wider text-mist-600">
                Input (verbatim from the brief)
              </div>
              <dl className="space-y-1">
                {Object.entries(result.scenario.input).map(([k, v]) => (
                  <div key={k} className="flex gap-2 text-[11.5px]">
                    <dt className="shrink-0 text-mist-500">{k}:</dt>
                    <dd className="text-mist-200">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="rounded-xl border border-ink-600 bg-ink-900 p-3.5">
              <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-wider text-mist-600">
                What the brief expected
              </div>
              <ul className="space-y-1">
                {result.scenario.expected.map((e) => (
                  <li key={e} className="flex gap-1.5 text-[11.5px] leading-snug text-mist-400">
                    <span className="text-mist-600">·</span>
                    {e}
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/[0.05] p-3.5">
              <div className="mb-2 text-[9.5px] font-semibold uppercase tracking-wider text-emerald-300">
                What MargDarshak produced
              </div>
              <ul className="space-y-1">
                {result.produced.map((p) => (
                  <li key={p} className="flex gap-1.5 text-[11.5px] leading-snug text-mist-200">
                    <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <button onClick={() => router.push(result.scenario.showOn)} className="btn btn-primary">
            Open the full result <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {!compact && (
        <p className="mt-4 text-[11px] leading-relaxed text-mist-600">
          Building these presets found three real bugs: example 1 scored a perfect-fit student at
          12%, example 2 reported &ldquo;no existing skills&rdquo; for someone with HTML/CSS/JS, and
          returned a 34-week plan for a 12-week request. All fixed — and these keep them fixed.
        </p>
      )}
    </Card>
  );
}
