/**
 * Guided career discovery for "Career Goal: Not sure".
 *
 * The problem statement's first worked example has a student whose goal is
 * literally "Not sure", and that is the most common state a second-year is
 * actually in. Asking such a student to tick interest checkboxes doesn't work:
 * they don't yet know what "systems" or "product" mean as day jobs, and
 * self-labelling is exactly the unreliable signal this product exists to
 * replace.
 *
 * So instead of asking what they like, we show them **forced choices between
 * two concrete pieces of work** and infer preferences from what they pick.
 * Same philosophy as the skill assessment: behaviour over self-report.
 *
 * Pair selection is adaptive. Each round we pick the pair that most
 * discriminates between the roles currently leading — maximum expected
 * information, the same principle the IRT engine uses to pick a question.
 */

import { ROLES, INTEREST_OPTIONS } from "../data/roles";
import { nearestRoles } from "./embed";

export interface DiscoveryOption {
  id: string;
  /** A concrete task, not an abstract interest. */
  text: string;
  /** Interest tags this choice is evidence for, with weights. */
  tags: Record<string, number>;
}

export interface DiscoveryPair {
  id: string;
  a: DiscoveryOption;
  b: DiscoveryOption;
}

type P = [id: string, aText: string, aTags: string, bText: string, bTags: string];

/**
 * Each side is a real task someone does on a Tuesday. Tag weights sum to
 * roughly 1 per side so no pair can dominate the inference.
 */
const PAIRS: P[] = [
  ["p1",
   "Make a slow page load in under a second", "web:0.5,building:0.3,systems:0.2",
   "Find out why 20% of users drop off at signup", "data:0.6,business:0.4"],
  ["p2",
   "Train a model to predict which students will get placed", "ai:0.7,data:0.3",
   "Design the screen that shows those predictions to a college", "visual:0.6,creative:0.4"],
  ["p3",
   "Get a service to stay up when traffic triples overnight", "systems:0.7,automation:0.3",
   "Decide which three features ship this quarter, and why", "business:0.6,people:0.4"],
  ["p4",
   "Break into a web app you've been paid to test", "security:0.8,logic:0.2",
   "Build the web app someone else will try to break", "building:0.6,web:0.4"],
  ["p5",
   "Spend a day making an animation feel exactly right", "creative:0.6,visual:0.4",
   "Spend a day making a query run 50× faster", "logic:0.5,systems:0.3,data:0.2"],
  ["p6",
   "Interview eight users and find the pattern nobody noticed", "people:0.6,research:0.4",
   "Read three papers and implement the one that works", "research:0.7,ai:0.3"],
  ["p7",
   "Ship something rough on Friday and fix it on Monday", "startup:0.7,building:0.3",
   "Spend the week making sure it can never break", "systems:0.6,logic:0.4"],
  ["p8",
   "Build an app people use on their phone on the bus", "mobile:0.7,building:0.3",
   "Build the dashboard a company runs its week on", "data:0.5,business:0.5"],
  ["p9",
   "Automate the thing your team does manually every week", "automation:0.7,systems:0.3",
   "Design the thing your team has never had before", "creative:0.5,visual:0.3,building:0.2"],
  ["p10",
   "Explain a hard technical trade-off to a non-technical director", "people:0.6,business:0.4",
   "Work alone for six hours on a problem nobody has solved", "research:0.6,logic:0.4"],
  ["p11",
   "Make an AI assistant stop making things up", "ai:0.7,logic:0.3",
   "Make a checkout flow people don't abandon", "web:0.4,visual:0.3,business:0.3"],
  ["p12",
   "Own one small service completely, end to end", "systems:0.5,building:0.5",
   "Touch twenty things a week across the whole product", "startup:0.7,building:0.3"],
  ["p13",
   "Turn a messy spreadsheet into a decision someone acts on", "data:0.7,business:0.3",
   "Turn a vague idea into something you can click", "creative:0.5,building:0.3,visual:0.2"],
  ["p14",
   "Figure out how an attacker got in, after the fact", "security:0.7,logic:0.3",
   "Figure out why the model's accuracy dropped last month", "ai:0.5,data:0.5"],
  ["p15",
   "Write the code", "building:0.8,logic:0.2",
   "Write the spec, then get five people aligned on it", "people:0.5,business:0.5"],
  ["p16",
   "Work on something a million people touch", "web:0.4,systems:0.4,business:0.2",
   "Work on something ten experts depend on", "research:0.6,ai:0.2,systems:0.2"],
];

function parseTags(s: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const part of s.split(",")) {
    const [k, v] = part.split(":");
    out[k.trim()] = Number(v);
  }
  return out;
}

export const DISCOVERY_PAIRS: DiscoveryPair[] = PAIRS.map(([id, at, atg, bt, btg]) => ({
  id,
  a: { id: `${id}a`, text: at, tags: parseTags(atg) },
  b: { id: `${id}b`, text: bt, tags: parseTags(btg) },
}));

const PAIR_BY_ID = new Map(DISCOVERY_PAIRS.map((p) => [p.id, p]));

export interface DiscoveryAnswer {
  pairId: string;
  /**
   * "skip" means genuinely no preference. Forcing a choice on a pair someone
   * is indifferent about injects noise that the inference then treats as
   * signal — so indifference is recorded as indifference. The pair still
   * counts as probed, so the selector moves on to a different dimension.
   */
  picked: "a" | "b" | "skip";
}

export interface DiscoveryResult {
  /** Inferred interest tags, strongest first. */
  interests: { id: string; label: string; weight: number }[];
  /** Top roles implied by those interests alone. */
  leaders: { roleId: string; title: string; affinity: number }[];
  /** Normalised 0-1 confidence that the leaders are stable. */
  confidence: number;
  answered: number;
  total: number;
}

/** Accumulate the tag vector implied by the answers so far. */
export function scoreAnswers(answers: DiscoveryAnswer[]): Record<string, number> {
  const acc: Record<string, number> = {};
  for (const ans of answers) {
    if (ans.picked === "skip") continue;
    const pair = PAIR_BY_ID.get(ans.pairId);
    if (!pair) continue;
    const chosen = ans.picked === "a" ? pair.a : pair.b;
    const rejected = ans.picked === "a" ? pair.b : pair.a;
    for (const [tag, w] of Object.entries(chosen.tags)) acc[tag] = (acc[tag] ?? 0) + w;
    // A rejection is weaker evidence than a choice, but it is evidence.
    for (const [tag, w] of Object.entries(rejected.tags)) acc[tag] = (acc[tag] ?? 0) - w * 0.4;
  }
  return acc;
}

/** How well does each role match the current tag vector? */
function roleAffinity(tagScores: Record<string, number>): { roleId: string; title: string; affinity: number }[] {
  const max = Math.max(1, ...Object.values(tagScores).map(Math.abs));
  return ROLES.map((r) => {
    let sum = 0;
    for (const t of r.interestTags) sum += (tagScores[t] ?? 0) / max;
    const affinity = r.interestTags.length ? sum / r.interestTags.length : 0;
    return { roleId: r.id, title: r.title, affinity: Number(affinity.toFixed(3)) };
  }).sort((a, b) => b.affinity - a.affinity);
}

/**
 * Pick the next pair by expected discrimination: the pair whose two sides
 * pull hardest in *opposite* directions among the roles currently in
 * contention. Asking something both leaders agree on teaches us nothing.
 */
export function selectNextPair(answers: DiscoveryAnswer[]): DiscoveryPair | null {
  const asked = new Set(answers.map((a) => a.pairId));
  const remaining = DISCOVERY_PAIRS.filter((p) => !asked.has(p.id));
  if (remaining.length === 0) return null;

  // How much evidence do we already have about each interest dimension?
  const probed: Record<string, number> = {};
  for (const a of answers) {
    const p = PAIR_BY_ID.get(a.pairId);
    if (!p) continue;
    for (const t of [...Object.keys(p.a.tags), ...Object.keys(p.b.tags)]) {
      probed[t] = (probed[t] ?? 0) + 1;
    }
  }

  const tagScores = scoreAnswers(answers);
  const leaders = roleAffinity(tagScores).slice(0, 6);

  let best = remaining[0];
  let bestGain = -Infinity;

  for (const pair of remaining) {
    // (1) Discrimination: how differently would the leading roles score?
    let spread = 0;
    for (const leader of leaders) {
      const role = ROLES.find((r) => r.id === leader.roleId);
      if (!role) continue;
      const aPull = role.interestTags.reduce((s, t) => s + (pair.a.tags[t] ?? 0), 0);
      const bPull = role.interestTags.reduce((s, t) => s + (pair.b.tags[t] ?? 0), 0);
      spread += Math.abs(aPull - bPull);
    }

    // (2) Exploration: pure discrimination kept re-probing the dimensions we
    // already understood, so a student who would have loved AI work was never
    // once asked about it in ten questions. Dimensions we know least about
    // are worth the most.
    let exploration = 0;
    for (const [t, w] of [...Object.entries(pair.a.tags), ...Object.entries(pair.b.tags)]) {
      exploration += w / (1 + (probed[t] ?? 0) * 1.6);
    }

    const gain = spread + exploration * 2.2;
    if (gain > bestGain) {
      bestGain = gain;
      best = pair;
    }
  }
  return best;
}

const LABEL = new Map(INTEREST_OPTIONS.map((o) => [o.id, o.label]));

export function summarise(answers: DiscoveryAnswer[], freeText?: string): DiscoveryResult {
  const tagScores = scoreAnswers(answers);

  // Free text is folded in as a soft prior over roles -> back onto tags.
  if (freeText && freeText.trim().length > 8) {
    for (const hit of nearestRoles(freeText, 4, 0.08)) {
      const role = ROLES.find((r) => r.id === hit.roleId);
      if (!role) continue;
      for (const t of role.interestTags) tagScores[t] = (tagScores[t] ?? 0) + hit.score * 1.6;
    }
  }

  const ranked = Object.entries(tagScores)
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const maxW = Math.max(1, ...ranked.map(([, v]) => v));

  const interests = ranked.slice(0, 6).map(([id, v]) => ({
    id,
    label: LABEL.get(id) ?? id,
    weight: Number((v / maxW).toFixed(2)),
  }));

  const leaders = roleAffinity(tagScores).slice(0, 6);

  // Confidence grows with evidence and with how clearly the top role leads.
  const gap = leaders.length > 2 ? leaders[0].affinity - leaders[2].affinity : 0;
  const coverage = Math.min(1, answers.length / 10);
  const confidence = Number(Math.max(0, Math.min(0.95, coverage * 0.7 + Math.min(0.3, gap * 0.9))).toFixed(2));

  return {
    interests,
    leaders,
    confidence,
    answered: answers.length,
    total: Math.min(DISCOVERY_PAIRS.length, 10),
  };
}
