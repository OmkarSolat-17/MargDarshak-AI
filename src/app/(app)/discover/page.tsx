"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Compass,
  Loader2,
  RefreshCw,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Meter, SectionTitle, cn } from "@/components/ui";
import { resolveRole } from "@/lib/roleRegistry";
import type { DiscoveryAnswer, DiscoveryPair, DiscoveryResult } from "@/lib/ai/discover";
import type { RoleMatch } from "@/lib/types";

export default function DiscoverPage() {
  const { state, refresh, patchProfile } = useApp();
  const router = useRouter();

  const [started, setStarted] = useState(false);
  const [pair, setPair] = useState<DiscoveryPair | null>(null);
  const [answers, setAnswers] = useState<DiscoveryAnswer[]>([]);
  const [summary, setSummary] = useState<DiscoveryResult | null>(null);
  const [matches, setMatches] = useState<RoleMatch[] | null>(null);
  const [freeText, setFreeText] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function step(next: DiscoveryAnswer[], action: "next" | "finish" = "next", text?: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, answers: next, freeText: text ?? freeText }),
      });
      const json = await res.json();
      setSummary(json.summary ?? null);
      if (action === "finish" || json.done) {
        if (action === "finish") {
          setMatches(json.matches ?? null);
          setDone(true);
          await refresh();
        } else {
          setPair(null);
        }
      } else {
        setPair(json.pair);
      }
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (started && answers.length === 0 && !pair) void step([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  function choose(picked: "a" | "b" | "skip") {
    if (!pair) return;
    const next = [...answers, { pairId: pair.id, picked }];
    setAnswers(next);
    void step(next);
  }

  function restart() {
    setAnswers([]);
    setPair(null);
    setSummary(null);
    setMatches(null);
    setDone(false);
    setFreeText("");
    void step([]);
  }

  // ------------------------------------------------------------- intro
  if (!started) {
    return (
      <div className="mx-auto max-w-3xl">
        <Card className="relative overflow-hidden p-8">
          <div className="absolute -right-20 -top-24 h-60 w-60 rounded-full bg-aqua-500/10 blur-3xl" />
          <div className="relative">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-gradient-to-br from-aqua-500 to-volt-500">
              <Compass className="h-5 w-5 text-white" />
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight text-white">
              &ldquo;I don&apos;t know what I want to do.&rdquo;
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-mist-300">
              That&apos;s the most common place to be in second year, and ticking interest
              checkboxes doesn&apos;t help — you can&apos;t pick &ldquo;systems&rdquo; as an
              interest if you&apos;ve never seen what that job looks like on a Tuesday.
            </p>
            <p className="mt-3 text-[15px] leading-relaxed text-mist-300">
              So this doesn&apos;t ask what you like. It shows you{" "}
              <strong className="text-white">pairs of real work</strong> and infers your
              preferences from what you pick — the same behaviour-over-self-report principle as the
              skill assessment. Each question is chosen to best separate the careers still in
              contention.
            </p>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                ["~10 choices", "Two minutes, no typing"],
                ["Adaptive", "Each pair splits the leaders"],
                ["No wrong answers", "It's preference, not ability"],
              ].map(([a, b]) => (
                <div key={a} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
                  <div className="font-mono text-[14px] font-semibold text-white">{a}</div>
                  <div className="mt-0.5 text-[11.5px] leading-snug text-mist-500">{b}</div>
                </div>
              ))}
            </div>

            <button onClick={() => setStarted(true)} className="btn btn-primary mt-7 !px-6 !py-3">
              Start <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-3 text-[11.5px] text-mist-500">
              Already know what you want?{" "}
              <Link href="/careers" className="text-volt-300 underline">
                Go straight to career matching
              </Link>
              .
            </p>
          </div>
        </Card>
      </div>
    );
  }

  // ------------------------------------------------------------ results
  if (done && summary) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Card className="p-6">
          <SectionTitle
            eyebrow={`${summary.answered} choices · ${Math.round(summary.confidence * 100)}% confidence`}
            title="Here's what your choices say about you"
            sub="These interests are now part of your profile and feed the fit half of every role score."
          />
          <div className="flex flex-wrap gap-2">
            {summary.interests.map((i) => (
              <div key={i.id} className="rounded-xl border border-volt-500/30 bg-volt-500/[0.07] px-3 py-2">
                <div className="text-[12.5px] font-semibold text-white">{i.label}</div>
                <div className="mt-1 w-24">
                  <Meter value={i.weight * 100} tone="volt" />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-6">
          <SectionTitle
            eyebrow="Your shortlist"
            title="Three to look at properly"
            sub="Scored with your inferred interests applied. Fit is how right it is for you; readiness is how far along you already are."
          />
          <div className="space-y-2">
            {(matches ?? []).slice(0, 5).map((m, i) => {
              const role = state ? resolveRole(state.profile, m.roleId) : undefined;
              if (!role) return null;
              return (
                <div
                  key={m.roleId}
                  className={cn(
                    "rounded-xl border p-4",
                    i === 0 ? "border-volt-500/45 bg-volt-500/[0.07]" : "border-ink-600 bg-ink-850",
                  )}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {i === 0 && (
                          <Badge tone="volt">
                            <Sparkles className="h-3 w-3" /> closest match
                          </Badge>
                        )}
                        <span className="text-[15px] font-semibold text-white">{role.title}</span>
                        <Badge tone="neutral">{m.stageLabel}</Badge>
                      </div>
                      <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-mist-400">
                        {role.summary}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <Badge tone="neutral">
                          ₹{role.salary.entry[0]}–{role.salary.entry[1]} LPA entry
                        </Badge>
                        <Badge tone="neutral">{m.weeksToReady}w to entry-ready</Badge>
                        {role.growth >= 20 && (
                          <Badge tone="aqua">
                            <TrendingUp className="h-3 w-3" />+{role.growth}%
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-4">
                      <div className="text-center">
                        <div className="font-mono text-xl font-bold leading-none text-volt-300">{m.fit}</div>
                        <div className="text-[9px] uppercase tracking-widest text-mist-500">fit</div>
                      </div>
                      <div className="text-center">
                        <div className="font-mono text-xl font-bold leading-none text-aqua-400">{m.readiness}</div>
                        <div className="text-[9px] uppercase tracking-widest text-mist-500">ready</div>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          onClick={async () => {
                            await patchProfile({ targetRoleId: m.roleId });
                            router.push("/roadmap");
                          }}
                          className="btn btn-primary !px-2.5 !py-1.5 !text-[11.5px]"
                        >
                          <Target className="h-3 w-3" /> Commit
                        </button>
                        <Link href={`/careers/${m.roleId}`} className="btn btn-ghost !px-2.5 !py-1.5 !text-[11.5px]">
                          Explore
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/careers" className="btn btn-ghost">
              See all 24 on the career map <ArrowRight className="h-4 w-4" />
            </Link>
            <button onClick={restart} className="btn btn-ghost">
              <RefreshCw className="h-3.5 w-3.5" /> Run it again
            </button>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed text-mist-500">
            Low confidence? That&apos;s honest — ten choices can only narrow a field, not decide for
            you. The fastest way to resolve it is to build one small thing in your top area and see
            whether you enjoy the Tuesday, not the job title.
          </p>
        </Card>
      </div>
    );
  }

  // ----------------------------------------------------------- choosing
  const progress = summary ? (summary.answered / summary.total) * 100 : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Card className="p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-[12px] font-medium text-mist-300">
            Which would you rather spend the day doing?
          </span>
          <span className="font-mono text-[11px] text-mist-500">
            {summary?.answered ?? 0} / {summary?.total ?? 10}
          </span>
        </div>
        <Meter value={progress} tone="volt" />
      </Card>

      {pair ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {(["a", "b"] as const).map((side) => (
            <button
              key={side}
              onClick={() => choose(side)}
              disabled={busy}
              className="glass glass-hover group flex min-h-[170px] flex-col justify-between rounded-2xl p-6 text-left disabled:opacity-60"
            >
              <span className="text-[16px] font-medium leading-relaxed text-mist-100 group-hover:text-white">
                {pair[side].text}
              </span>
              <span className="mt-4 inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-mist-500 group-hover:text-volt-300">
                Choose this <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          ))}
          <button
            onClick={() => choose("skip")}
            disabled={busy}
            className="col-span-full rounded-xl border border-dashed border-ink-600 py-2.5 text-[12px] text-mist-500 transition-colors hover:border-ink-500 hover:text-mist-300 disabled:opacity-60"
          >
            Genuinely no preference — skip this one
          </button>
        </div>
      ) : (
        <Card className="p-10">
          <div className="flex items-center justify-center gap-2 text-mist-400">
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Picking the question that separates
                your leaders…
              </>
            ) : (
              <span>That&apos;s enough to work with.</span>
            )}
          </div>
        </Card>
      )}

      {/* live leaderboard — shows the inference working */}
      {summary && summary.answered >= 2 && (
        <Card className="p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-mist-500">
              Currently leading
            </span>
            <span className="font-mono text-[10.5px] text-mist-600">
              confidence {Math.round(summary.confidence * 100)}%
            </span>
          </div>
          <div className="space-y-1.5">
            {summary.leaders.slice(0, 4).map((l) => (
              <div key={l.roleId} className="flex items-center gap-3">
                <span className="w-44 shrink-0 truncate text-[12px] text-mist-200">{l.title}</span>
                <Meter value={Math.max(4, l.affinity * 100)} tone="volt" />
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* optional free text, folded in as a prior */}
      {summary && summary.answered >= 4 && (
        <Card className="p-4">
          <label className="label">Anything you already know you enjoy? (optional)</label>
          <div className="flex gap-2">
            <input
              value={freeText}
              onChange={(e) => setFreeText(e.target.value)}
              placeholder="e.g. I liked the database module, and I hate frontend"
              className="input"
            />
            <button
              onClick={() => void step(answers, "finish")}
              disabled={busy}
              className="btn btn-primary shrink-0"
            >
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              Finish now
            </button>
          </div>
        </Card>
      )}

      {summary && summary.answered >= summary.total && (
        <button onClick={() => void step(answers, "finish")} disabled={busy} className="btn btn-primary w-full !py-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
          Show my shortlist
        </button>
      )}
    </div>
  );
}
