"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileText,
  Loader2,
  Scan,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Empty, Meter, Ring, SectionTitle, cn } from "@/components/ui";
import type { ResumeReport } from "@/lib/ai/resume";

export default function ResumeLabPage() {
  const { state } = useApp();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [report, setReport] = useState<ResumeReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);

  async function run(useStored = false) {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/resume-lab", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: useStored ? undefined : text }),
      });
      const json = await res.json();
      if (json.ok) setReport(json.report);
      else setError(json.error);
    } finally {
      setBusy(false);
    }
  }

  const hasStored = Boolean(state?.profile.resumeText);

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <SectionTitle
        eyebrow="Resume Lab"
        title="The one resume check only this app can do"
        sub="Generic resume tools can tell you a bullet is weak. They can't tell you that you've listed Docker and scored 22 on it — because they never tested you. MargDarshak holds both sides of that comparison."
      />

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <label className="label !mb-0">Your resume</label>
          {hasStored && (
            <button onClick={() => void run(true)} disabled={busy} className="btn btn-ghost !py-1.5 !text-[11.5px]">
              <FileText className="h-3.5 w-3.5" /> Use the one on file
            </button>
          )}
        </div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={8}
          placeholder="Paste your resume — experience and project bullets matter most."
          className="input resize-y font-mono !text-[12px] leading-relaxed"
        />
        {error && <p className="mt-2 text-[12px] text-rose-300">{error}</p>}
        <button onClick={() => void run(false)} disabled={busy || text.trim().length < 60} className="btn btn-primary mt-3">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Scan className="h-4 w-4" />}
          {busy ? "Analysing…" : "Analyse against my target role"}
        </button>
      </Card>

      {!report && !busy && (
        <Empty
          title="Three checks, one of them unique"
          body="A recruiter keyword screen simulated for your target role · claims you'd struggle to defend, cross-referenced against your assessment · and bullet rewrites that are forbidden from inventing achievements you didn't earn."
        />
      )}

      {report && (
        <>
          {/* ───────────────────────────────── screen simulation */}
          <Card className="p-6">
            <div className="grid gap-6 md:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center gap-2">
                <Ring value={report.screenScore} size={118} stroke={10} label="screen" />
                <Badge tone={report.screenScore >= 70 ? "good" : report.screenScore >= 45 ? "warn" : "bad"}>
                  vs {report.roleTitle}
                </Badge>
              </div>
              <div>
                <h3 className="text-[15px] font-semibold text-white">Keyword screen simulation</h3>
                <p className="mt-2 text-[14px] leading-relaxed text-mist-200">{report.verdict}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone="good">{report.found.length} requirements found</Badge>
                  <Badge tone="bad">{report.missing.length} missing</Badge>
                  <Badge tone="neutral">
                    {report.stats.quantified}/{report.stats.bullets} bullets quantified
                  </Badge>
                  {report.stats.weakVerbs > 0 && <Badge tone="warn">{report.stats.weakVerbs} weak openers</Badge>}
                </div>
              </div>
            </div>

            {report.silentWins.length > 0 && (
              <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-400/[0.07] p-4">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                  <TrendingUp className="h-3.5 w-3.5" /> Free points — you have these but didn&apos;t write them down
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {report.silentWins.map((s) => (
                    <span key={s.skillId} className="chip !border-amber-400/40 !text-amber-100">
                      {s.name}
                      <span className="font-mono text-amber-300/70">{s.level}/100</span>
                    </span>
                  ))}
                </div>
                <p className="mt-2 text-[12px] text-amber-100/80">
                  A recruiter searching for {report.roleTitle} will not find you on these. Adding them is a
                  five-minute change with a bigger payoff than anything else on this page.
                </p>
              </div>
            )}

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Found in your resume
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {report.found.map((h) => (
                    <span key={h.skillId} className="chip !border-emerald-400/35 !text-emerald-100">
                      {h.name} <span className="font-mono text-emerald-300/60">w{h.weight}</span>
                    </span>
                  ))}
                  {report.found.length === 0 && <span className="text-[12px] text-mist-500">Nothing matched.</span>}
                </div>
              </div>
              <div>
                <div className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-rose-300">
                  A screener wouldn&apos;t find
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {report.missing.slice(0, 12).map((h) => (
                    <span key={h.skillId} className="chip !border-rose-400/30 !text-rose-100">
                      {h.name} <span className="font-mono text-rose-300/60">w{h.weight}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          {/* ───────────────────────────────── claim risk */}
          {report.claimRisks.length > 0 && (
            <Card className="p-5">
              <SectionTitle
                eyebrow="Claimed vs proven"
                title="What you'd struggle to defend in the room"
                sub="Cross-referenced against your assessment results. No other resume tool can run this check, because no other resume tool tested you."
              />
              <div className="space-y-2">
                {report.claimRisks.map((c) => (
                  <div
                    key={c.skillId}
                    className={cn(
                      "flex gap-3 rounded-xl border p-3.5",
                      c.severity === "high"
                        ? "border-rose-400/35 bg-rose-400/[0.06]"
                        : c.severity === "medium"
                          ? "border-amber-400/30 bg-amber-400/[0.05]"
                          : "border-ink-600 bg-ink-850",
                    )}
                  >
                    <ShieldAlert
                      className={cn(
                        "mt-0.5 h-4 w-4 shrink-0",
                        c.severity === "high" ? "text-rose-300" : c.severity === "medium" ? "text-amber-300" : "text-mist-500",
                      )}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[13px] font-semibold text-white">{c.name}</span>
                        <Badge tone={c.severity === "high" ? "bad" : c.severity === "medium" ? "warn" : "neutral"}>
                          {c.severity} risk
                        </Badge>
                        <span className="font-mono text-[11px] text-mist-400">
                          {c.level}/100 {c.verified ? "(verified)" : "(unverified)"}
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-mist-300">{c.advice}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* ───────────────────────────────── bullet rewrites */}
          <Card className="p-5">
            <SectionTitle
              eyebrow={`${report.bullets.length} bullets`}
              title="Rewritten, without inventing anything"
              sub="Where a number is missing you get a bracketed placeholder telling you what to measure — never a fabricated metric. Inflating a student's resume is how you get them caught in the interview."
              right={<Badge tone={report.rewrittenBy === "llm" ? "aqua" : "volt"}>{report.rewrittenBy === "llm" ? "AI rewrite" : "rule-based rewrite"}</Badge>}
            />
            <div className="space-y-3">
              {report.bullets.map((b, i) => (
                <div key={i} className="rounded-xl border border-ink-600 bg-ink-850 p-4">
                  <div className="flex flex-wrap gap-1.5">
                    {b.flags.length === 0 ? (
                      <Badge tone="good">
                        <CheckCircle2 className="h-2.5 w-2.5" /> already strong
                      </Badge>
                    ) : (
                      b.flags.map((f) => (
                        <Badge key={f} tone="warn">
                          <AlertTriangle className="h-2.5 w-2.5" />
                          {f}
                        </Badge>
                      ))
                    )}
                  </div>
                  <p className="mt-2.5 text-[12.5px] leading-relaxed text-mist-500 line-through decoration-rose-400/40">
                    {b.original}
                  </p>
                  <div className="mt-2 flex items-start gap-2 rounded-lg border border-emerald-400/25 bg-emerald-400/[0.05] p-3">
                    <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    <p className="min-w-0 flex-1 text-[13px] leading-relaxed text-mist-100">{b.rewritten}</p>
                    <button
                      onClick={() => {
                        void navigator.clipboard?.writeText(b.rewritten);
                        setCopied(i);
                        setTimeout(() => setCopied(null), 1400);
                      }}
                      className="shrink-0 rounded p-1 text-mist-500 transition-colors hover:bg-ink-800 hover:text-white"
                      title="Copy"
                    >
                      {copied === i ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  {b.why && <p className="mt-1.5 text-[11.5px] text-mist-500">{b.why}</p>}
                </div>
              ))}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link href="/roadmap" className="btn btn-ghost">
                Close the missing skills <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/interview" className="btn btn-ghost">
                Rehearse defending these
              </Link>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
