"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  ClipboardPaste,
  ExternalLink,
  Loader2,
  ScanSearch,
  Target,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, Ring, SectionTitle, cn } from "@/components/ui";
import { DEMO_JD } from "@/lib/data/demo";
import type { JdFitReport } from "@/lib/ai/jdfit";

const VERDICT_STYLE: Record<
  JdFitReport["recommendation"],
  { label: string; tone: "good" | "volt" | "warn" | "bad"; ring: string }
> = {
  "apply-now": { label: "Apply today", tone: "good", ring: "text-emerald-300" },
  "apply-with-prep": { label: "Apply after one fix", tone: "volt", ring: "text-volt-300" },
  stretch: { label: "Stretch — get a referral", tone: "warn", ring: "text-amber-300" },
  "not-yet": { label: "Not yet", tone: "bad", ring: "text-rose-300" },
};

export default function JdFitPage() {
  const { state, patchProfile } = useApp();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<JdFitReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function analyse(jd?: string) {
    const body = (jd ?? text).trim();
    if (body.length < 80) {
      setError("Paste the full posting — at least a few lines of requirements.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/jd-fit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: body }),
      });
      const json = await res.json();
      if (json.ok) setReport(json.report);
      else setError(json.error ?? "Couldn't analyse that.");
    } finally {
      setBusy(false);
    }
  }

  const v = report ? VERDICT_STYLE[report.recommendation] : null;

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <SectionTitle
        eyebrow="Job fit analyser"
        title="Paste a real job description. Get an honest verdict."
        sub="Requirements are weighted by where they appear — a skill under 'Must have' outranks one under 'Nice to have'. Then they're scored against your verified profile, and must-have gaps are penalised explicitly, because that's what actually bins a resume."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <label className="label !mb-0">Job description</label>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setText(DEMO_JD);
                void analyse(DEMO_JD);
              }}
              disabled={busy}
              className="btn btn-ghost !py-1.5 !text-[11.5px]"
            >
              <ClipboardPaste className="h-3.5 w-3.5" /> Use a sample posting
            </button>
          </div>
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={9}
          placeholder="Paste the whole posting — responsibilities, must-haves, nice-to-haves, the lot."
          className="input resize-y font-mono !text-[12px] leading-relaxed"
        />
        {error && <p className="mt-2 text-[12px] text-rose-300">{error}</p>}
        <button onClick={() => void analyse()} disabled={busy} className="btn btn-primary mt-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanSearch className="h-4 w-4" />}
          Analyse fit
        </button>
      </Card>

      {!report && !busy && (
        <Empty
          title="No analysis yet"
          body="This runs entirely on the deterministic extraction engine — no model call, no waiting, no data leaving the server."
        />
      )}

      {report && v && (
        <>
          {/* --------------------------------------------------- verdict */}
          <Card className="relative overflow-hidden p-6">
            <div className="absolute -right-16 -top-20 h-56 w-56 rounded-full bg-volt-500/10 blur-3xl" />
            <div className="relative grid gap-6 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-2">
                <Ring value={report.fitScore} size={122} stroke={10} label="fit" />
                <Badge tone={v.tone}>{v.label}</Badge>
              </div>
              <div>
                <p className="text-[15px] leading-relaxed text-mist-100">{report.verdict}</p>
                {report.seniorityFlag && (
                  <div className="mt-3 flex gap-2 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                    <p className="text-[13px] leading-relaxed text-amber-100">{report.seniorityFlag}</p>
                  </div>
                )}
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="neutral">{report.requirements.length} requirements parsed</Badge>
                  <Badge tone="good">{report.matched.length} already met</Badge>
                  <Badge tone="bad">{report.mustHaveGaps.length} must-have gaps</Badge>
                  <Badge tone="warn">
                    {report.hoursToClose}h · {report.weeksToClose} weeks to close
                  </Badge>
                </div>
                {report.closestRole && (
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-[12.5px] text-mist-400">
                    <span>Closest role in our taxonomy:</span>
                    <Link
                      href={`/careers/${report.closestRole.roleId}`}
                      className="inline-flex items-center gap-1 font-medium text-volt-300 hover:underline"
                    >
                      {report.closestRole.title} <ExternalLink className="h-3 w-3" />
                    </Link>
                    {state?.targetRoleId !== report.closestRole.roleId && (
                      <button
                        onClick={() => void patchProfile({ targetRoleId: report.closestRole!.roleId })}
                        className="btn btn-ghost !px-2 !py-1 !text-[11px]"
                      >
                        <Target className="h-3 w-3" /> Make this my target
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* ------------------------------------------- requirements */}
            <Card className="p-5">
              <SectionTitle
                eyebrow="Extracted requirements"
                title="What they're actually filtering on"
                sub="Weight is inferred from section placement and repetition."
              />
              <div className="space-y-2">
                {report.requirements.slice(0, 14).map((r) => (
                  <div key={r.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {r.attainment >= 0.75 ? (
                          <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        ) : (
                          <span
                            className={cn(
                              "h-1.5 w-1.5 shrink-0 rounded-full",
                              r.mustHave ? "bg-rose-400" : "bg-amber-400",
                            )}
                          />
                        )}
                        <span className="truncate text-[12.5px] font-medium text-mist-100">{r.name}</span>
                        {r.mustHave && <Badge tone="bad">must-have</Badge>}
                        {r.verified && <Badge tone="good">verified</Badge>}
                      </div>
                      <span className="shrink-0 font-mono text-[11px] text-mist-400">
                        {r.current} · w{r.weight.toFixed(1)}
                      </span>
                    </div>
                    <Meter
                      className="mt-2"
                      value={r.attainment * 100}
                      tone={r.attainment >= 0.75 ? "good" : r.mustHave ? "bad" : "warn"}
                    />
                    {r.snippet && (
                      <p className="mt-1.5 truncate text-[10.5px] italic text-mist-600">&ldquo;{r.snippet}&rdquo;</p>
                    )}
                  </div>
                ))}
              </div>
            </Card>

            <div className="space-y-4">
              {/* ------------------------------------------ quick wins */}
              <Card className="p-5">
                <SectionTitle
                  eyebrow="Highest leverage"
                  title="Quick wins before you apply"
                  sub="Gaps worth under 25 hours, ranked by weight per hour."
                />
                {report.quickWins.length ? (
                  <div className="space-y-2">
                    {report.quickWins.map((q) => (
                      <div key={q.skillId} className="flex items-center gap-3 rounded-xl border border-ink-600 bg-ink-850 p-3">
                        <Zap className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-medium text-mist-100">{q.name}</div>
                          {q.resource && (
                            <a
                              href={q.resource.url}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-[11px] text-volt-300 hover:underline"
                            >
                              {q.resource.title}
                            </a>
                          )}
                        </div>
                        <span className="shrink-0 font-mono text-[12px] text-white">{q.hours}h</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[12.5px] text-mist-500">
                    No cheap wins here — the gaps on this posting are all substantial.
                  </p>
                )}
              </Card>

              {/* -------------------------------------- talking points */}
              <Card className="p-5">
                <SectionTitle
                  eyebrow="In the interview"
                  title="Lead with these"
                  sub="Requirements you already clear, matched to their own words."
                />
                {report.talkingPoints.length ? (
                  <ul className="space-y-2">
                    {report.talkingPoints.map((t, i) => (
                      <li
                        key={i}
                        className="rounded-xl border border-ink-600 bg-ink-850 p-3 text-[12.5px] leading-relaxed text-mist-300"
                        dangerouslySetInnerHTML={{
                          __html: t.replace(/\*\*(.+?)\*\*/g, '<strong class="text-white">$1</strong>'),
                        }}
                      />
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-mist-500">
                    Nothing on this posting is a current strength. That&apos;s the honest answer — work the
                    roadmap first.
                  </p>
                )}
                <Link href="/roadmap" className="btn btn-ghost mt-3 w-full !text-[12px]">
                  Close these gaps in my plan <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
