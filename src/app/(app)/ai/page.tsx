"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  BrainCircuit,
  CheckCircle2,
  Cpu,
  Loader2,
  Network,
  ShieldCheck,
  Sparkles,
  Workflow,
  XCircle,
  Zap,
} from "lucide-react";
import { useApp } from "@/components/providers";
import { Badge, Card, SectionTitle, cn } from "@/components/ui";

interface Status {
  configured: boolean;
  provider: string;
  model: string;
  storage: string;
  lastError: string | null;
  ping: { ok: boolean; ms: number; reply: string } | null;
}

/** Every place intelligence is applied, and which layer owns it. */
const TOUCHPOINTS: {
  surface: string;
  what: string;
  layer: "deterministic" | "generative" | "hybrid";
  technique: string;
  fallback: string;
}[] = [
  {
    surface: "Resume & JD parsing",
    what: "Free text → skill signals with quoted evidence and a confidence",
    layer: "deterministic",
    technique: "Hand-built 384-dim IDF-weighted hashed vector space + alias matching + proficiency cue bands",
    fallback: "—",
  },
  {
    surface: "GitHub import",
    what: "Public repos → skill evidence weighted by code volume, recency and stars",
    layer: "deterministic",
    technique: "GitHub REST API + language/topic mapping into the skill graph",
    fallback: "—",
  },
  {
    surface: "Skill assessment",
    what: "Adaptive test that converges on your true ability",
    layer: "deterministic",
    technique: "2-parameter logistic IRT, maximum Fisher information item selection, EAP estimation",
    fallback: "—",
  },
  {
    surface: "Career matching",
    what: "Fit and readiness scored separately across every role",
    layer: "deterministic",
    technique: "Weighted requirement vectors, transfer analysis, proportional blocker penalty",
    fallback: "—",
  },
  {
    surface: "Skill-gap ranking",
    what: "What to close first, by return on hours",
    layer: "deterministic",
    technique: "importance^1.6 × deficit × demand × unlock-factor ÷ log-damped cost",
    fallback: "—",
  },
  {
    surface: "Roadmap planning",
    what: "Prerequisite-correct plan packed into your real weekly hours",
    layer: "deterministic",
    technique: "Kahn topological sort + precedence-constrained greedy knapsack with unlock-aware scoring",
    fallback: "—",
  },
  {
    surface: "Project selection",
    what: "Fewest projects covering the most gap per hour",
    layer: "deterministic",
    technique: "Greedy weighted set-cover",
    fallback: "—",
  },
  {
    surface: "Guided discovery",
    what: "Forced choices between real tasks infer your interests without asking you to self-label",
    layer: "deterministic",
    technique: "Adaptive pair selection: discrimination among leading roles + exploration bonus on under-probed dimensions",
    fallback: "—",
  },
  {
    surface: "Resume screen simulation",
    what: "Which role-critical keywords a recruiter search would and wouldn't find in your document",
    layer: "deterministic",
    technique: "Weighted requirement coverage over the extracted document, plus 'silent wins' detection",
    fallback: "—",
  },
  {
    surface: "Claim-risk cross-check",
    what: "Skills your resume claims that your assessment says you can't defend",
    layer: "deterministic",
    technique: "Join of extracted resume claims against verified ability, severity-weighted by role requirement",
    fallback: "—",
  },
  {
    surface: "Interview preparation plan",
    what: "What a hiring loop for your role actually tests, weighted, built from your own gaps",
    layer: "deterministic",
    technique: "Role-family round model with per-round topic selection from the gap analysis",
    fallback: "—",
  },
  {
    surface: "Resume bullet rewriting",
    what: "Outcome-first rewrites that never invent an achievement you didn't earn",
    layer: "generative",
    technique: "Constrained rewriting; missing metrics return as bracketed placeholders naming what to measure",
    fallback: "Rule-based rewrite: verb replacement, ownership voice, placeholder insertion",
  },
  {
    surface: "Open-world role synthesis",
    what: "Any career you can describe becomes a scored role with a requirement vector",
    layer: "generative",
    technique: "Structured JSON generation constrained to our 145-skill taxonomy, then validated and clamped",
    fallback: "Vector-space blend of the nearest known roles",
  },
  {
    surface: "Mock interview questions",
    what: "Questions written from your verified strengths, gaps and roadmap projects",
    layer: "generative",
    technique: "Grounded structured generation with per-question justification",
    fallback: "Curated bank selected by the same profile signals",
  },
  {
    surface: "Answer grading",
    what: "Rubric scoring of free-text answers with a model answer",
    layer: "generative",
    technique: "Rubric-constrained JSON grading against what a strong answer contains",
    fallback: "Heuristic scorer: structure cues, quantification, ownership verbs, filler density",
  },
  {
    surface: "Career mentor",
    what: "Advice that can only reference your real numbers",
    layer: "hybrid",
    technique: "Deterministic grounding block + engine-drafted answer, rewritten by the model under a no-invented-numbers rule",
    fallback: "Embedding-based intent router answering from the engine directly",
  },
];

const LAYER_META = {
  deterministic: { label: "Deterministic", color: "#818cf8", icon: Workflow },
  generative: { label: "Generative AI", color: "#22d3ee", icon: Sparkles },
  hybrid: { label: "Hybrid", color: "#34d399", icon: Network },
};

export default function AiPage() {
  const { state } = useApp();
  const [status, setStatus] = useState<Status | null>(null);
  const [probing, setProbing] = useState(false);

  async function load(probe = false) {
    if (probe) setProbing(true);
    try {
      const res = await fetch(`/api/ai-status${probe ? "?probe=1" : ""}`, { cache: "no-store" });
      setStatus(await res.json());
    } finally {
      setProbing(false);
    }
  }

  useEffect(() => {
    void load(false);
  }, []);

  const counts = {
    deterministic: TOUCHPOINTS.filter((t) => t.layer === "deterministic").length,
    generative: TOUCHPOINTS.filter((t) => t.layer === "generative").length,
    hybrid: TOUCHPOINTS.filter((t) => t.layer === "hybrid").length,
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        eyebrow="AI transparency"
        title="Exactly what the AI does — and what it is not allowed to do"
        sub="Trajectory is a hybrid system. Maths that should be auditable is computed deterministically; judgement that genuinely needs a language model gets one. This page exists because 'we used AI' is not a design decision, and a career recommendation you cannot audit is one you should not trust."
      />

      {/* ------------------------------------------------------- live status */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center gap-4">
          <div
            className={cn(
              "grid h-12 w-12 shrink-0 place-items-center rounded-xl",
              status?.configured
                ? "bg-gradient-to-br from-aqua-500 to-volt-500"
                : "border border-ink-600 bg-ink-800",
            )}
          >
            <Cpu className={cn("h-5 w-5", status?.configured ? "text-white" : "text-mist-500")} />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[15px] font-semibold text-white">
                {status?.configured ? "Generative layer active" : "Generative layer not configured"}
              </span>
              <Badge tone={status?.configured ? "good" : "warn"}>
                {status?.configured ? status.provider : "deterministic only"}
              </Badge>
              {status?.model && <Badge tone="aqua">{status.model}</Badge>}
              {status?.storage && <Badge tone="neutral">storage: {status.storage}</Badge>}
            </div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-mist-400">
              {status?.configured
                ? "Model resolved automatically from the provider's live model list, so a renamed or deprecated model never breaks the app."
                : "Every score, match, gap, roadmap and project recommendation still works. Generative features fall back to deterministic equivalents, labelled as such."}
            </p>
            {status?.lastError && (
              <p className="mt-1.5 font-mono text-[11px] text-rose-300">last error: {status.lastError}</p>
            )}
          </div>
          <button onClick={() => void load(true)} disabled={probing || !status?.configured} className="btn btn-ghost shrink-0">
            {probing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Activity className="h-3.5 w-3.5" />}
            Test round-trip
          </button>
        </div>

        {status?.ping && (
          <div
            className={cn(
              "mt-4 flex items-center gap-2 rounded-xl border p-3",
              status.ping.ok
                ? "border-emerald-400/30 bg-emerald-400/[0.06]"
                : "border-rose-400/30 bg-rose-400/[0.06]",
            )}
          >
            {status.ping.ok ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            ) : (
              <XCircle className="h-4 w-4 text-rose-300" />
            )}
            <span className="text-[12.5px] text-mist-200">
              {status.ping.ok
                ? `Live call succeeded in ${status.ping.ms}ms — model replied "${status.ping.reply}"`
                : `Live call failed after ${status.ping.ms}ms — deterministic fallbacks are carrying the product`}
            </span>
          </div>
        )}
      </Card>

      {/* --------------------------------------------------------- the rule */}
      <div className="grid gap-4 md:grid-cols-3">
        {[
          {
            icon: ShieldCheck,
            title: "The model never decides a number",
            body: "Fit, readiness, gap priority, hours, weeks, project selection — all computed by code you can read. The model is given them and told to preserve them exactly.",
          },
          {
            icon: Zap,
            title: "The model does what code can't",
            body: "Inventing a role profile for a career nobody enumerated. Interviewing you. Grading an open-ended answer. These are genuinely generative problems.",
          },
          {
            icon: BrainCircuit,
            title: "Generated structure is validated",
            body: "Synthesised roles have every skill id checked against the taxonomy and every weight clamped. A response that mostly hallucinated is rejected, not shipped.",
          },
        ].map(({ icon: Icon, title, body }) => (
          <Card key={title} className="p-5">
            <Icon className="h-5 w-5 text-volt-300" />
            <h3 className="mt-3 text-[14px] font-semibold text-white">{title}</h3>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-mist-400">{body}</p>
          </Card>
        ))}
      </div>

      {/* ------------------------------------------------------ touchpoints */}
      <Card className="p-5">
        <SectionTitle
          eyebrow={`${TOUCHPOINTS.length} touchpoints · ${counts.deterministic} deterministic · ${counts.generative} generative · ${counts.hybrid} hybrid`}
          title="Every place intelligence is applied"
        />
        <div className="space-y-2">
          {TOUCHPOINTS.map((t) => {
            const meta = LAYER_META[t.layer];
            const Icon = meta.icon;
            return (
              <div
                key={t.surface}
                className="grid gap-2 rounded-xl border border-ink-600 bg-ink-850 p-3.5 lg:grid-cols-[1.1fr_1.4fr_1fr]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: meta.color }} />
                    <span className="text-[13px] font-semibold text-white">{t.surface}</span>
                  </div>
                  <div className="mt-1 text-[11.5px] leading-snug text-mist-400">{t.what}</div>
                </div>
                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-wider text-mist-600">Technique</div>
                  <div className="mt-0.5 font-mono text-[11px] leading-snug text-mist-300">{t.technique}</div>
                </div>
                <div>
                  <div className="text-[9.5px] font-semibold uppercase tracking-wider text-mist-600">
                    {t.layer === "deterministic" ? "Layer" : "Without an API key"}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-mist-400">
                    {t.layer === "deterministic" ? (
                      <Badge tone="volt">always available</Badge>
                    ) : (
                      t.fallback
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* --------------------------------------------------------- services */}
      <Card className="p-5">
        <SectionTitle
          eyebrow="Disclosure"
          title="Third-party services used"
          sub="Declared in full, as the problem statement requires."
        />
        <div className="grid gap-3 md:grid-cols-2">
          {[
            [
              "Google Gemini API",
              status?.model ? `Model ${status.model}, auto-resolved` : "Optional — role synthesis, interview questions, answer grading, mentor prose",
              "Optional. Also supports Anthropic, OpenAI and local Ollama via one env var.",
            ],
            ["GitHub REST API", "Public repository metadata for skill evidence", "Unauthenticated, 60 req/hr. No token required."],
            ["unpdf (pdf.js)", "Resume PDF text extraction, server-side", "Runs locally. No document leaves the server."],
            ["Node built-in SQLite", "Anonymous session storage", "Zero dependencies and no compiler. Falls back to a JSON file store on older Node."],
          ].map(([name, use, note]) => (
            <div key={name} className="rounded-xl border border-ink-600 bg-ink-850 p-3.5">
              <div className="text-[13px] font-semibold text-white">{name}</div>
              <div className="mt-1 text-[12px] text-mist-300">{use}</div>
              <div className="mt-1 text-[11px] text-mist-500">{note}</div>
            </div>
          ))}
        </div>
        <p className="mt-4 text-[11.5px] leading-relaxed text-mist-500">
          No training data is collected, no profile is shared with any third party beyond the single
          model call that a generative feature requires, and the whole product runs with zero
          external AI services if you remove the key.
          {state?.engine.llm === false &&
            " You are currently running in exactly that mode."}
        </p>
      </Card>
    </div>
  );
}
