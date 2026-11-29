/**
 * Readiness stages.
 *
 * The original model had one number — "you are 10% of the way to AI Engineer,
 * 121 weeks to go" — which is technically true and completely useless to a
 * second-year student. Nobody plans in 121-week units.
 *
 * Careers are reached in stages, and each stage unlocks a different *kind* of
 * opportunity. A student 14 weeks in isn't an AI Engineer, but they are
 * eligible for things they weren't eligible for before. That's the honest and
 * motivating framing, and it's how the problem statement's own worked example
 * is written ("12 weeks → build and document an end-to-end ML project").
 */

export type StageId = "explorer" | "foundation" | "internship" | "entry" | "competitive";

export interface Stage {
  id: StageId;
  label: string;
  /** Weighted role coverage required to reach this stage. */
  threshold: number;
  tagline: string;
  unlocks: string;
  color: string;
}

export const STAGES: Stage[] = [
  {
    id: "explorer",
    label: "Explorer",
    threshold: 0,
    tagline: "Sampling the field to find out whether you actually like it.",
    unlocks: "Open-source issues labelled good-first-issue · college club projects · hackathons.",
    color: "#94a3b8",
  },
  {
    id: "foundation",
    label: "Foundation",
    threshold: 22,
    tagline: "The prerequisites are in place. You can build without fighting the basics.",
    unlocks: "Your first real portfolio project · unpaid or stipend internships · campus teams.",
    color: "#818cf8",
  },
  {
    id: "internship",
    label: "Internship-Ready",
    threshold: 46,
    tagline: "You can contribute to a real codebase with supervision.",
    unlocks: "Paid internships · freelance work · startup part-time roles · referrals start landing.",
    color: "#22d3ee",
  },
  {
    id: "entry",
    label: "Entry-Job-Ready",
    threshold: 68,
    tagline: "You can survive a full hiring loop for this role.",
    unlocks: "Full-time entry roles · on-campus placement shortlists · off-campus applications.",
    color: "#34d399",
  },
  {
    id: "competitive",
    label: "Competitive",
    threshold: 85,
    tagline: "You'd beat most applicants in the pool, not just clear the bar.",
    unlocks: "Product-company loops · top-of-band offers · your pick of teams.",
    color: "#fbbf24",
  },
];

export function stageFor(coverage: number): Stage {
  let current = STAGES[0];
  for (const s of STAGES) if (coverage >= s.threshold) current = s;
  return current;
}

export function nextStage(coverage: number): Stage | null {
  return STAGES.find((s) => s.threshold > coverage) ?? null;
}

export interface StageProjection {
  stage: Stage;
  reached: boolean;
  /** Coverage points still needed. */
  pointsAway: number;
  hours: number;
  weeks: number;
}

/**
 * Translate "coverage points" into hours using the student's own gap list.
 *
 * We walk the prioritised gaps in order and accumulate how much coverage each
 * one buys per hour it costs, so the projection reflects *this* student's
 * actual cheapest route rather than a flat average.
 */
export function projectStages(
  coverage: number,
  gaps: { hours: number; weight: number; deficit: number; target: number }[],
  totalWeight: number,
  hoursPerWeek: number,
): StageProjection[] {
  // Coverage gained by fully closing gap g = weight * (deficit/target) / totalWeight * 100
  const steps = gaps
    .filter((g) => g.hours > 0)
    .map((g) => ({
      hours: g.hours,
      points: totalWeight > 0 ? (g.weight * Math.min(1, g.deficit / Math.max(1, g.target)) * 100) / totalWeight : 0,
    }));

  return STAGES.map((stage) => {
    const pointsAway = Math.max(0, stage.threshold - coverage);
    if (pointsAway <= 0) {
      return { stage, reached: true, pointsAway: 0, hours: 0, weeks: 0 };
    }
    let acc = 0;
    let hours = 0;
    for (const s of steps) {
      if (acc >= pointsAway) break;
      const need = pointsAway - acc;
      if (s.points <= 0) continue;
      const fraction = Math.min(1, need / s.points);
      hours += s.hours * fraction;
      acc += s.points * fraction;
    }
    // Ran out of gap list before hitting the threshold — unreachable from this
    // role's requirement vector alone.
    const reachable = acc >= pointsAway - 0.5;
    return {
      stage,
      reached: false,
      pointsAway: Number(pointsAway.toFixed(1)),
      hours: reachable ? Math.round(hours) : -1,
      weeks: reachable ? Math.max(1, Math.ceil(hours / Math.max(2, hoursPerWeek))) : -1,
    };
  });
}

/** What the student reaches by the end of their stated horizon. */
export function stageAtHorizon(
  coverage: number,
  projections: StageProjection[],
  horizonWeeks: number,
): { stage: Stage; isNew: boolean } {
  let best = stageFor(coverage);
  let isNew = false;
  for (const p of projections) {
    if (p.reached) continue;
    if (p.weeks > 0 && p.weeks <= horizonWeeks) {
      best = p.stage;
      isNew = true;
    }
  }
  return { stage: best, isNew };
}
