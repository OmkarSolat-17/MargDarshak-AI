"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  FileText,
  Github,
  Loader2,
  Quote,
  Sparkles,
  Upload,
  Wand2,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, Meter, SectionTitle, cn } from "@/components/ui";
import { INTEREST_OPTIONS } from "@/lib/data/roles";
import { DEMO_RESUME } from "@/lib/data/demo";
import type { ExtractedEvidence } from "@/lib/types";
import type { GithubReport } from "@/lib/ai/github";

const STEPS = ["Evidence", "Interests", "Reality check"] as const;

export default function OnboardingPage() {
  const router = useRouter();
  const { state, refresh, patchProfile } = useApp();
  const [step, setStep] = useState(0);

  // step 1
  const [resumeText, setResumeText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [resumeResult, setResumeResult] = useState<{
    evidence: ExtractedEvidence[];
    stats: { sentences: number; lexicalHits: number; semanticHits: number };
    hints: Record<string, string | number | undefined>;
    unmatched: string[];
  } | null>(null);
  const [ghUser, setGhUser] = useState("");
  const [ghBusy, setGhBusy] = useState(false);
  const [ghReport, setGhReport] = useState<GithubReport | null>(null);
  const [ghError, setGhError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // step 2
  const [interests, setInterests] = useState<string[]>([]);

  // step 3
  const [hours, setHours] = useState(10);
  const [horizon, setHorizon] = useState(16);
  const [name, setName] = useState("");
  const [gradYear, setGradYear] = useState(new Date().getFullYear() + 1);
  const [branch, setBranch] = useState("Computer Science");
  const [degree, setDegree] = useState("B.Tech");

  async function parseResume(text?: string, file?: File) {
    setParsing(true);
    try {
      let res: Response;
      if (file) {
        const fd = new FormData();
        fd.append("file", file);
        res = await fetch("/api/ingest/resume", { method: "POST", body: fd });
      } else {
        res = await fetch("/api/ingest/resume", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: text ?? resumeText }),
        });
      }
      const json = await res.json();
      if (json.ok) {
        setResumeResult(json);
        if (json.hints?.name) setName(json.hints.name);
        if (json.hints?.gradYear) setGradYear(json.hints.gradYear);
        if (json.hints?.branch) setBranch(json.hints.branch);
        if (json.hints?.degree) setDegree(json.hints.degree);
        if (json.hints?.github) setGhUser(json.hints.github);
        await refresh();
      }
    } finally {
      setParsing(false);
    }
  }

  async function runGithub() {
    if (!ghUser.trim()) return;
    setGhBusy(true);
    setGhError(null);
    try {
      const res = await fetch("/api/ingest/github", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username: ghUser }),
      });
      const json = await res.json();
      if (json.ok) {
        setGhReport(json.report);
        await refresh();
      } else {
        setGhError(json.error ?? "Couldn't read that profile.");
      }
    } finally {
      setGhBusy(false);
    }
  }

  async function finish() {
    await patchProfile({
      name,
      interests,
      hoursPerWeek: hours,
      horizonWeeks: horizon,
      education: { degree, branch, gradYear },
      onboarded: true,
    });
    router.push("/assessment");
  }

  const evidenceCount = resumeResult?.evidence.length ?? 0;
  const skillCount = Object.keys(state?.profile.skills ?? {}).length;

  return (
    <div className="mx-auto max-w-4xl">
      {/* stepper */}
      <div className="mb-6 flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <div
              className={cn(
                "flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-semibold transition-colors",
                i < step
                  ? "border-emerald-400 bg-emerald-400 text-ink-950"
                  : i === step
                    ? "border-volt-400 bg-volt-500/15 text-volt-300"
                    : "border-ink-600 text-mist-600",
              )}
            >
              {i < step ? <Check className="h-3.5 w-3.5" /> : i + 1}
            </div>
            <span className={cn("text-[12px] font-medium", i === step ? "text-white" : "text-mist-500")}>{s}</span>
            {i < STEPS.length - 1 && <div className="h-px flex-1 bg-ink-700" />}
          </div>
        ))}
      </div>

      {/* ------------------------------------------------------- step 1 */}
      {step === 0 && (
        <div className="space-y-4">
          <Card className="p-6">
            <SectionTitle
              eyebrow="Step 1"
              title="Give the engine something real to read"
              sub="We extract skills with quoted evidence — a line like 'reduced p95 from 800ms to 120ms' is read as a much stronger claim than 'familiar with performance'. Nothing is uploaded anywhere; parsing happens on this server."
            />

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="label">Paste your resume</label>
                <textarea
                  value={resumeText}
                  onChange={(e) => setResumeText(e.target.value)}
                  rows={10}
                  placeholder="Paste the full text of your resume here…"
                  className="input resize-y font-mono !text-[12px] leading-relaxed"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    onClick={() => void parseResume()}
                    disabled={parsing || resumeText.trim().length < 40}
                    className="btn btn-primary !py-2 !text-[12.5px]"
                  >
                    {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                    Extract skills
                  </button>
                  <button
                    onClick={() => fileRef.current?.click()}
                    disabled={parsing}
                    className="btn btn-ghost !py-2 !text-[12.5px]"
                  >
                    <Upload className="h-3.5 w-3.5" /> Upload PDF / TXT
                  </button>
                  <button
                    onClick={() => {
                      setResumeText(DEMO_RESUME);
                      void parseResume(DEMO_RESUME);
                    }}
                    disabled={parsing}
                    className="btn btn-ghost !py-2 !text-[12.5px]"
                  >
                    <FileText className="h-3.5 w-3.5" /> Use a sample
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".pdf,.txt,.md"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void parseResume(undefined, f);
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="label">GitHub username (optional, no token needed)</label>
                <div className="flex gap-2">
                  <input
                    value={ghUser}
                    onChange={(e) => setGhUser(e.target.value)}
                    placeholder="e.g. torvalds"
                    className="input"
                    onKeyDown={(e) => e.key === "Enter" && void runGithub()}
                  />
                  <button onClick={() => void runGithub()} disabled={ghBusy} className="btn btn-ghost shrink-0 !py-2">
                    {ghBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Github className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed text-mist-500">
                  We read your public repos and weight each language by code volume, recency and
                  stars — then turn that into skill evidence. Forks are ignored.
                </p>

                {ghError && (
                  <div className="mt-3 rounded-lg border border-rose-400/30 bg-rose-400/[0.07] p-3 text-[12px] text-rose-300">
                    {ghError}
                  </div>
                )}

                {ghReport?.ok && (
                  <div className="mt-3 space-y-3 rounded-xl border border-ink-600 bg-ink-850 p-4">
                    <div className="grid grid-cols-3 gap-2 text-center">
                      {[
                        ["repos", ghReport.analysedRepos],
                        ["stars", ghReport.totalStars],
                        ["active 12m", ghReport.activeLast12Months],
                      ].map(([l, v]) => (
                        <div key={String(l)}>
                          <div className="font-mono text-base font-semibold text-white">{v as number}</div>
                          <div className="text-[10px] uppercase tracking-wider text-mist-500">{l}</div>
                        </div>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {ghReport.topLanguages.slice(0, 6).map((l) => (
                        <span key={l.language} className="chip">
                          {l.language} <span className="text-mist-500">{l.share}%</span>
                        </span>
                      ))}
                    </div>
                    {ghReport.signals.length > 0 && (
                      <ul className="space-y-1 border-t border-ink-700 pt-2">
                        {ghReport.signals.slice(0, 3).map((s) => (
                          <li key={s} className="text-[11.5px] leading-snug text-mist-400">
                            • {s}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </Card>

          {resumeResult && (
            <Card className="p-6">
              <SectionTitle
                eyebrow="Extraction report"
                title={`${evidenceCount} skills found across ${resumeResult.stats.sentences} lines`}
                sub={`${resumeResult.stats.lexicalHits} literal alias matches · ${resumeResult.stats.semanticHits} semantic matches from lines with no keyword. Every level below is an estimate with a confidence attached — the assessment is what turns these into verified numbers.`}
              />
              <div className="grid gap-2 sm:grid-cols-2">
                {resumeResult.evidence.slice(0, 14).map((e) => (
                  <div key={e.skillId} className="rounded-xl border border-ink-600 bg-ink-850 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-[13px] font-medium text-mist-100">{e.name}</span>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge tone={e.method === "semantic" ? "aqua" : "neutral"}>{e.method}</Badge>
                        <span className="font-mono text-[12px] text-white">{e.level}</span>
                      </div>
                    </div>
                    <Meter className="mt-2" value={e.level} tone="volt" />
                    {e.snippet && (
                      <p className="mt-2 flex gap-1.5 text-[11px] italic leading-snug text-mist-500">
                        <Quote className="mt-0.5 h-2.5 w-2.5 shrink-0" />
                        {e.snippet}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </Card>
          )}

          <div className="flex items-center justify-between">
            <p className="text-[12px] text-mist-500">
              {skillCount > 0 ? `${skillCount} skills in your profile so far.` : "You can also skip and self-report later."}
            </p>
            <button onClick={() => setStep(1)} className="btn btn-primary">
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- step 2 */}
      {step === 1 && (
        <div className="space-y-4">
          <Card className="p-6">
            <SectionTitle
              eyebrow="Step 2"
              title="What kind of work actually holds your attention?"
              sub="This feeds the interest-fit term of the match score (25% of it). Pick three to six — being honest here matters more than being impressive."
            />
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {INTEREST_OPTIONS.map((opt) => {
                const on = interests.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setInterests((prev) => (on ? prev.filter((i) => i !== opt.id) : [...prev, opt.id]))
                    }
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-all",
                      on
                        ? "border-volt-500/60 bg-volt-500/[0.1]"
                        : "border-ink-600 bg-ink-850 hover:border-ink-500",
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn("text-[13px] font-semibold", on ? "text-white" : "text-mist-200")}>
                        {opt.label}
                      </span>
                      {on && <Check className="h-3.5 w-3.5 text-volt-300" />}
                    </div>
                    <p className="mt-0.5 text-[11.5px] text-mist-500">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </Card>

          <div className="flex items-center justify-between">
            <button onClick={() => setStep(0)} className="btn btn-ghost">
              Back
            </button>
            <button onClick={() => setStep(2)} disabled={interests.length === 0} className="btn btn-primary">
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* ------------------------------------------------------- step 3 */}
      {step === 2 && (
        <div className="space-y-4">
          <Card className="p-6">
            <SectionTitle
              eyebrow="Step 3"
              title="The reality check"
              sub="Every hour estimate in this product is computed against these two numbers. Put down what you'll actually do, not what you wish you'd do — an optimistic plan you abandon is worse than a modest one you finish."
            />

            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="label">Your name</label>
                  <input value={name} onChange={(e) => setName(e.target.value)} className="input" placeholder="Full name" />
                </div>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="label">Degree</label>
                    <input value={degree} onChange={(e) => setDegree(e.target.value)} className="input" />
                  </div>
                  <div className="col-span-2">
                    <label className="label">Branch</label>
                    <input value={branch} onChange={(e) => setBranch(e.target.value)} className="input" />
                  </div>
                </div>
                <div>
                  <label className="label">Graduation year</label>
                  <input
                    type="number"
                    value={gradYear}
                    onChange={(e) => setGradYear(Number(e.target.value))}
                    className="input"
                  />
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label className="label !mb-0">Hours per week you can study</label>
                    <span className="font-mono text-lg font-semibold text-white">{hours}h</span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={40}
                    value={hours}
                    onChange={(e) => setHours(Number(e.target.value))}
                    className="w-full accent-indigo-500"
                  />
                  <p className="mt-1.5 text-[11.5px] text-mist-500">
                    {hours < 6
                      ? "Tight, but consistent beats heroic. The plan will prioritise ruthlessly."
                      : hours < 15
                        ? "Realistic alongside a full course load."
                        : hours < 25
                          ? "Serious commitment — this compresses timelines a lot."
                          : "Full-time intensity. Make sure it's sustainable for the whole horizon."}
                  </p>
                </div>

                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label className="label !mb-0">Planning horizon</label>
                    <span className="font-mono text-lg font-semibold text-white">{horizon}w</span>
                  </div>
                  <input
                    type="range"
                    min={4}
                    max={52}
                    value={horizon}
                    onChange={(e) => setHorizon(Number(e.target.value))}
                    className="w-full accent-cyan-500"
                  />
                  <p className="mt-1.5 text-[11.5px] text-mist-500">
                    ≈ {Math.round((hours * horizon) / 10) * 10} total hours of capacity. Anything the plan
                    can&apos;t fit gets explicitly deferred rather than quietly compressed.
                  </p>
                </div>
              </div>
            </div>
          </Card>

          <div className="flex items-center justify-between">
            <button onClick={() => setStep(1)} className="btn btn-ghost">
              Back
            </button>
            <button onClick={() => void finish()} className="btn btn-primary">
              <Sparkles className="h-4 w-4" /> Verify my level
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
