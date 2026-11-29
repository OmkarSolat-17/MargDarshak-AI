/**
 * Every place intelligence is applied in Trajectory.
 *
 * Single source of truth: the /ai transparency page renders this list, and
 * the landing page derives its headline counts from it. They drifted apart
 * once already — the landing page advertised "7 deterministic algorithms"
 * long after the real figure had moved — so neither hard-codes a number now.
 */

export type Layer = "deterministic" | "generative" | "hybrid";

export interface Touchpoint {
  surface: string;
  what: string;
  layer: Layer;
  technique: string;
  fallback: string;
}

export const TOUCHPOINTS: Touchpoint[] = [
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

export const TOUCHPOINT_COUNTS = {
  deterministic: TOUCHPOINTS.filter((t) => t.layer === "deterministic").length,
  generative: TOUCHPOINTS.filter((t) => t.layer === "generative").length,
  hybrid: TOUCHPOINTS.filter((t) => t.layer === "hybrid").length,
  total: TOUCHPOINTS.length,
};
