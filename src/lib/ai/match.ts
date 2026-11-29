/**
 * Explainable career matching — two axes, not one.
 *
 * The first version of this file collapsed everything into a single score, and
 * testing it against the problem statement's own worked example exposed the
 * flaw: a 2nd-year with Python, basic maths and a stated love of AI scored
 * **12%** for AI Engineer. The ranking was right (AI/ML came top) but the
 * number was both demoralising and wrong-headed — it was measuring *how far
 * along they are* and labelling it *how well this suits them*.
 *
 * Those are different questions and they deserve different numbers:
 *
 *   FIT       — is this the right direction for you?  Interest alignment,
 *               how much of your existing skill mass transfers, market
 *               reality, and whether the entry barrier suits your stage.
 *               A beginner can legitimately be a 90% fit.
 *
 *   READINESS — how far along are you?  Weighted attainment of the role's
 *               requirement vector, minus a penalty for hard blockers so you
 *               can't "match" a backend role with zero SQL.
 *
 * Plotting every role on fit × readiness gives four honest quadrants:
 * Pursue Now, Build Toward, Quick Win, and Not For You.
 */

import { ROLES, type Role } from "../data/roles";
import { allRolesFor } from "../roleRegistry";
import { SKILL_BY_ID } from "../data/skills";
import { stageFor, type Stage } from "./stages";
import type { Profile, RoleMatch, MatchDriver, SkillState } from "../types";

// Fit sub-weights
const F_INTEREST = 0.42;
const F_TRANSFER = 0.33;
const F_MARKET = 0.15;
const F_STAGE = 0.1;

/** How the two axes combine into a single ordering score. */
const S_FIT = 0.65;
const S_READY = 0.35;

function levelOf(profile: Profile, skillId: string): SkillState | undefined {
  return profile.skills[skillId];
}

/** Hours of study still required for a role, accounting for prerequisites. */
export function hoursToReady(profile: Profile, role: Role): number {
  let total = 0;
  const counted = new Set<string>();

  const addSkill = (skillId: string, target: number) => {
    if (counted.has(skillId)) return;
    counted.add(skillId);
    const skill = SKILL_BY_ID.get(skillId);
    if (!skill) return;
    const current = levelOf(profile, skillId)?.level ?? 0;
    const deficit = Math.max(0, target - current);
    if (deficit <= 0) return;
    // Learning is not linear: the last 20 points cost more than the first 20.
    const fraction = deficit / 70;
    const difficulty = 1 + Math.max(0, (target - 55) / 100);
    total += skill.hours * fraction * difficulty;

    for (const p of skill.prereqs) {
      const pCur = levelOf(profile, p)?.level ?? 0;
      if (pCur < 55) addSkill(p, 60);
    }
  };

  for (const req of role.skills) addSkill(req.skillId, req.target);
  return Math.round(total);
}

export interface SkillFitResult {
  coverage: number;
  penalty: number;
  drivers: MatchDriver[];
}

/** READINESS axis: weighted attainment of the requirement vector. */
export function skillFit(profile: Profile, role: Role): SkillFitResult {
  let weighted = 0;
  let totalWeight = 0;
  let penalty = 0;
  const drivers: MatchDriver[] = [];

  for (const req of role.skills) {
    const skill = SKILL_BY_ID.get(req.skillId);
    if (!skill) continue;
    const state = levelOf(profile, req.skillId);
    const level = state?.level ?? 0;
    const attainment = Math.min(1, level / req.target);
    weighted += req.weight * attainment;
    totalWeight += req.weight;

    // Hard blocker: a must-have skill you're less than half-way to.
    if (req.weight >= 4 && attainment < 0.5) {
      penalty += (req.weight / 5) * (0.5 - attainment) * 0.22;
    }

    drivers.push({
      skillId: req.skillId,
      name: skill.name,
      weight: req.weight,
      level,
      target: req.target,
      contribution: 0,
    });
  }

  const coverage = totalWeight === 0 ? 0 : weighted / totalWeight;
  for (const d of drivers) {
    const attainment = Math.min(1, d.level / d.target);
    d.contribution = Number((((d.weight * attainment) / totalWeight) * 100).toFixed(2));
  }

  return { coverage, penalty: Math.min(0.3, penalty), drivers };
}

/**
 * Rarity of each interest tag across the taxonomy. Matching "ai" (4 roles)
 * says far more about a student than matching "building" (half the catalogue).
 */
const TAG_IDF: Map<string, number> = (() => {
  const df = new Map<string, number>();
  for (const r of ROLES) for (const t of new Set(r.interestTags)) df.set(t, (df.get(t) ?? 0) + 1);
  const idf = new Map<string, number>();
  for (const [t, n] of df) idf.set(t, Math.log(ROLES.length / (1 + n)) + 0.35);
  return idf;
})();

const tagWeight = (t: string) => TAG_IDF.get(t) ?? Math.log(ROLES.length) + 0.35;

/**
 * How well does this role serve what the student said they enjoy?
 *
 * The first version used plain recall over the role's tag set, which is
 * structurally unfair: a student with two stated interests can never "cover" a
 * role carrying five tags, so broad roles were penalised and a student who
 * said "AI, problem solving" saw Game Developer outrank AI Engineer. Scoring
 * from the student's side — what fraction of *their* interest mass this role
 * satisfies, weighted by how distinctive each interest is — fixes that.
 */
export function interestFit(profile: Profile, role: Role): number {
  const picked = profile.interests;
  if (picked.length === 0) return 0.5;
  const tags = new Set(role.interestTags);

  let matched = 0;
  let total = 0;
  for (const p of picked) {
    const w = tagWeight(p);
    total += w;
    if (tags.has(p)) matched += w;
  }
  const studentCoverage = total > 0 ? matched / total : 0;

  // A secondary nudge for roles that are *mostly* about what you like, rather
  // than merely touching it.
  const hits = role.interestTags.filter((t) => picked.includes(t)).length;
  const roleCoverage = role.interestTags.length ? hits / role.interestTags.length : 0;

  return Math.min(1, 0.78 * studentCoverage + 0.22 * roleCoverage);
}

/**
 * What share of the skill mass you've already accumulated counts toward this
 * role? This is the "your existing strengths transfer here" signal, and it's
 * what lets a beginner with the *right* beginner skills rank above a beginner
 * with irrelevant ones.
 */
export function transferFit(profile: Profile, role: Role): number {
  const weights = new Map(role.skills.map((s) => [s.skillId, s.weight]));
  let relevant = 0;
  let total = 0;
  for (const s of Object.values(profile.skills)) {
    if (s.level <= 0) continue;
    total += s.level * 5;
    const w = weights.get(s.skillId);
    if (w) relevant += s.level * w;
    else {
      // Partial credit for a prerequisite of something the role needs.
      const skill = SKILL_BY_ID.get(s.skillId);
      const feeds = skill
        ? role.skills.some((r) => SKILL_BY_ID.get(r.skillId)?.prereqs.includes(s.skillId))
        : false;
      if (feeds) relevant += s.level * 2;
    }
  }
  if (total === 0) return 0;
  return Math.min(1, relevant / total);
}

function marketFit(role: Role): number {
  const demand = role.demandIndex / 100;
  const growth = Math.min(1, Math.max(0, role.growth / 45));
  return Math.min(1, 0.68 * demand + 0.32 * growth);
}

/** Does the entry barrier suit where this student currently is? */
function stageFit(role: Role, coverage: number): number {
  const barrier = role.entryBarrier === "high" ? 0.55 : role.entryBarrier === "medium" ? 0.78 : 1;
  // A high barrier stops mattering once you're actually close.
  return Math.min(1, barrier + coverage * (1 - barrier));
}

function rationaleFor(
  role: Role,
  fit: number,
  readiness: number,
  stage: Stage,
  interest: number,
  transfer: number,
  strengths: MatchDriver[],
  blockers: MatchDriver[],
  weeks: number,
): string {
  const bits: string[] = [];

  if (fit >= 0.72) bits.push(`**Strong directional fit**`);
  else if (fit >= 0.52) bits.push(`**Plausible direction**`);
  else bits.push(`**Weak fit on current evidence**`);

  if (interest >= 0.65) bits.push("it matches what you said you enjoy");
  else if (interest < 0.3) bits.push("it sits outside your stated interests");

  if (transfer >= 0.45) bits.push(`most of what you already know transfers here`);
  else if (transfer > 0.15) bits.push(`some of your existing skills transfer`);
  else if (Object.keys(role.skills).length) bits.push(`almost none of your current skills transfer yet`);

  const top = strengths.slice(0, 2).map((s) => s.name);
  const miss = blockers.slice(0, 2).map((s) => s.name);

  const parts: string[] = [`${bits.join("; ")}.`];
  parts.push(`You're at the **${stage.label}** stage for this role (${readiness.toFixed(0)}% of the hiring bar).`);
  if (top.length) parts.push(`${top.join(" and ")} already clear the bar.`);
  if (miss.length) parts.push(`${miss.join(" and ")} ${miss.length > 1 ? "are" : "is"} what stands between you and interviews.`);
  parts.push(
    weeks <= 12
      ? `Entry-ready in roughly ${weeks} weeks at your current pace.`
      : weeks <= 30
        ? `Entry-ready in about ${weeks} weeks — but you clear meaningful stages well before that.`
        : `Full entry-readiness is a ${weeks}-week project. Aim at the next stage, not the finish line.`,
  );
  return parts.join(" ");
}

export function matchRole(profile: Profile, role: Role): RoleMatch {
  const sf = skillFit(profile, role);
  const interest = interestFit(profile, role);
  const transfer = transferFit(profile, role);
  const market = marketFit(role);

  // The penalty is proportional, not subtractive. Subtracting a flat 0.3 from
  // a beginner's 0.10 coverage floored every early-stage role at zero and
  // destroyed the ranking signal — the penalty exists to stop someone *looking*
  // ready with a critical hole, not to erase genuine early progress.
  const readinessRaw = sf.coverage * (1 - Math.min(0.35, sf.penalty));
  const readiness = Math.round(readinessRaw * 100);

  const fitRaw =
    F_INTEREST * interest +
    F_TRANSFER * transfer +
    F_MARKET * market +
    F_STAGE * stageFit(role, sf.coverage);
  const fit = Math.round(Math.max(0, Math.min(100, fitRaw * 100)));

  const score = Math.round(Math.max(0, Math.min(100, S_FIT * fit + S_READY * readiness)));

  const sorted = [...sf.drivers];
  const strengths = sorted
    .filter((d) => d.level / d.target >= 0.72)
    .sort((a, b) => b.weight * b.level - a.weight * a.level)
    .slice(0, 5);
  const blockers = sorted
    .filter((d) => d.level / d.target < 0.72)
    .sort((a, b) => b.weight * (b.target - b.level) - a.weight * (a.target - a.level))
    .slice(0, 5);

  const hours = hoursToReady(profile, role);
  const weeks = Math.max(1, Math.ceil(hours / Math.max(2, profile.hoursPerWeek)));
  const stage = stageFor(readiness);

  let verifiedWeight = 0;
  let allWeight = 0;
  for (const req of role.skills) {
    allWeight += req.weight;
    if (profile.skills[req.skillId]?.verified) verifiedWeight += req.weight;
  }
  const confidence = Number(Math.min(0.95, 0.3 + (allWeight ? verifiedWeight / allWeight : 0) * 0.65).toFixed(2));

  return {
    roleId: role.id,
    score,
    fit,
    readiness,
    stageId: stage.id,
    stageLabel: stage.label,
    quadrant: quadrantFor(fit, readiness),
    components: [
      { label: "Interest alignment", score: Number((interest * 100).toFixed(1)), weight: F_INTEREST },
      { label: "Skills that transfer", score: Number((transfer * 100).toFixed(1)), weight: F_TRANSFER },
      { label: "Market reality", score: Number((market * 100).toFixed(1)), weight: F_MARKET },
      { label: "Stage suitability", score: Number((stageFit(role, sf.coverage) * 100).toFixed(1)), weight: F_STAGE },
    ],
    strengths,
    blockers,
    coverage: Number((sf.coverage * 100).toFixed(1)),
    blockerPenalty: Number((sf.penalty * 100).toFixed(1)),
    hoursToReady: hours,
    weeksToReady: weeks,
    rationale: rationaleFor(role, fitRaw, readiness, stage, interest, transfer, strengths, blockers, weeks),
    confidence,
  };
}

export type Quadrant = "pursue-now" | "build-toward" | "quick-win" | "not-for-you";

export const QUADRANT_META: Record<Quadrant, { label: string; blurb: string; color: string }> = {
  "pursue-now": {
    label: "Pursue now",
    blurb: "Right direction and you're already close. This is where your next application should go.",
    color: "#34d399",
  },
  "build-toward": {
    label: "Build toward",
    blurb: "Right direction, early stage. Worth committing to — the distance is the only problem.",
    color: "#818cf8",
  },
  "quick-win": {
    label: "Closer than it's suited",
    blurb: "You could get hired here sooner, but it's not what you said you wanted. A pragmatic fallback.",
    color: "#fbbf24",
  },
  "not-for-you": {
    label: "Not for you",
    blurb: "Neither aligned nor close. Ignore unless something changes.",
    color: "#6b7490",
  },
};

/** Readiness at which a role stops being aspirational and starts being live. */
const READY_CUT = 45;

export function quadrantFor(fit: number, readiness: number, fitCut = 55): Quadrant {
  const fitHigh = fit >= fitCut;
  const readyHigh = readiness >= READY_CUT;
  if (fitHigh && readyHigh) return "pursue-now";
  if (fitHigh) return "build-toward";
  if (readyHigh) return "quick-win";
  return "not-for-you";
}

/**
 * Quadrant boundaries are relative to each student's own spread, not absolute.
 *
 * Fit scores compress or spread depending on how many interests someone picked
 * — a student who selected five interests can't score as highly on any single
 * role as one who picked two. With a fixed cut-off, the five-interest student
 * saw almost every role land in "not for you", which is both wrong and
 * demoralising. Using their own distribution keeps the quadrants meaningful
 * for everyone, with an absolute floor so a genuinely poor fit stays poor.
 */
function fitCutFor(fits: number[]): number {
  if (fits.length === 0) return 55;
  const sorted = [...fits].sort((a, b) => a - b);
  const p62 = sorted[Math.floor(sorted.length * 0.62)] ?? 55;
  return Math.max(38, Math.min(62, p62));
}

export function rankRoles(profile: Profile, limit = ROLES.length + 8): RoleMatch[] {
  const matches = allRolesFor(profile).map((r) => matchRole(profile, r));
  const cut = fitCutFor(matches.map((m) => m.fit));
  for (const m of matches) m.quadrant = quadrantFor(m.fit, m.readiness, cut);
  return matches.sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Single-role lookup that still gets a cohort-consistent quadrant. */
export function matchRoleInContext(profile: Profile, roleId: string): RoleMatch | undefined {
  return rankRoles(profile).find((m) => m.roleId === roleId);
}

/**
 * Roles that are *adjacent* to the student's top match — same skill DNA,
 * different day job. Useful for "I didn't know this job existed".
 */
export function adjacentRoles(roleId: string, limit = 4): { roleId: string; overlap: number }[] {
  const base = ROLES.find((r) => r.id === roleId);
  if (!base) return [];
  const baseMap = new Map(base.skills.map((s) => [s.skillId, s.weight]));
  return ROLES.filter((r) => r.id !== roleId)
    .map((r) => {
      let shared = 0;
      let total = 0;
      for (const s of r.skills) {
        total += s.weight;
        const w = baseMap.get(s.skillId);
        if (w) shared += Math.min(w, s.weight);
      }
      return { roleId: r.id, overlap: total ? Number(((shared / total) * 100).toFixed(1)) : 0 };
    })
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, limit);
}
