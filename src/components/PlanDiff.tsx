"use client";

import { ArrowDown, ArrowUp, GitCompareArrows, Minus, Plus, X } from "lucide-react";
import { useState } from "react";
import { Badge, Card, cn } from "./ui";
import type { PlanDiff as PlanDiffType } from "@/lib/ai/diff";

function Delta({ value, suffix = "", invert = false }: { value: number; suffix?: string; invert?: boolean }) {
  if (value === 0) return <span className="font-mono text-[12px] text-mist-500">no change</span>;
  const good = invert ? value < 0 : value > 0;
  return (
    <span className={cn("inline-flex items-center gap-0.5 font-mono text-[12px]", good ? "text-emerald-300" : "text-amber-300")}>
      {value > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
      {Math.abs(value)}
      {suffix}
    </span>
  );
}

/**
 * Makes "adaptability" visible: the plan reacted to what you just did, and
 * here is precisely how.
 */
export function PlanDiff({ diff, onDismiss }: { diff: PlanDiffType; onDismiss?: () => void }) {
  const [open, setOpen] = useState(true);
  if (!open) return null;

  return (
    <Card className="relative overflow-hidden border-aqua-500/35 p-5">
      <div className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-aqua-500/10 blur-3xl" />
      <div className="relative">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-aqua-500 to-volt-500">
              <GitCompareArrows className="h-4 w-4 text-white" />
            </div>
            <div>
              <h3 className="text-[14.5px] font-semibold text-white">Your plan just changed</h3>
              <p className="mt-0.5 text-[11.5px] text-mist-500">
                Triggered by: {diff.to.reason} · recomputed end to end
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setOpen(false);
              onDismiss?.();
            }}
            className="rounded-lg p-1.5 text-mist-600 transition-colors hover:bg-ink-800 hover:text-mist-300"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-4">
          {[
            ["Readiness", <Delta key="r" value={diff.readinessDelta} />, `now ${diff.to.readiness}`],
            ["Coverage", <Delta key="c" value={diff.coverageDelta} suffix="%" />, `now ${diff.to.coverage}%`],
            ["Plan length", <Delta key="w" value={diff.weeksDelta} suffix="w" invert />, `now ${diff.to.totalWeeks}w`],
            ["Study hours", <Delta key="h" value={diff.hoursDelta} suffix="h" invert />, `now ~${diff.to.totalHours}h`],
          ].map(([label, node, sub]) => (
            <div key={String(label)} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
              <div className="text-[9.5px] font-semibold uppercase tracking-wider text-mist-600">{label as string}</div>
              <div className="mt-1">{node as React.ReactNode}</div>
              <div className="mt-0.5 text-[10.5px] text-mist-600">{sub as string}</div>
            </div>
          ))}
        </div>

        {diff.headlines.length > 0 && (
          <ul className="mt-4 space-y-1.5">
            {diff.headlines.map((h) => (
              <li
                key={h}
                className="flex gap-2 text-[12.5px] leading-snug text-mist-200"
                dangerouslySetInnerHTML={{
                  __html: `<span class="text-aqua-400">▸</span><span>${h.replace(
                    /\*\*(.+?)\*\*/g,
                    '<strong class="text-white">$1</strong>',
                  )}</span>`,
                }}
              />
            ))}
          </ul>
        )}

        {(diff.addedSkills.length > 0 || diff.removedSkills.length > 0) && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {diff.addedSkills.slice(0, 6).map((s) => (
              <Badge key={s.id} tone="good">
                <Plus className="h-2.5 w-2.5" />
                {s.name}
              </Badge>
            ))}
            {diff.removedSkills.slice(0, 6).map((s) => (
              <Badge key={s.id} tone="warn">
                <Minus className="h-2.5 w-2.5" />
                {s.name}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
