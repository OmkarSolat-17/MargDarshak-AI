/**
 * Explainable career matching.
 *
 * Three independent signals, combined with fixed, auditable weights:
 *
 *   SKILL FIT (60%)  weighted attainment of the role's requirement vector,
 *                    with a penalty for hard blockers (a high-weight skill
 *                    you're nowhere near). Averaging alone would let someone
 *                    "match" a backend role with zero SQL.
 *   INTEREST FIT (25%) overlap between the student's selected interests and
 *                    the role's interest tags, plus work-style alignment.
 *   REALITY FIT (15%) market demand, entry barrier vs the student's current
 *                    level, and how reachable the role is in their horizon.
 *
 * Every number the UI shows can be traced back to one of these terms — the
 * point is that a student should be able to argue with the recommendation.
 */

import { ROLES, type Role } from "../data/roles";
import { SKILL_BY_ID } from "../data/skills";
import type { Profile, RoleMatch, MatchDriver, SkillState } from "../types";

const W_SKILL = 0.6;
const W_INTEREST = 0.25;
const W_REALITY = 0.15;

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
      contribution: Number((((req.weight * attainment) / Math.max(1, totalWeight)) * 100).toFixed(2)),
    });
  }

  const coverage = totalWeight === 0 ? 0 : weighted / totalWeight;

  // Recompute contributions against the final total weight.
  for (const d of drivers) {
    const attainment = Math.min(1, d.level / d.target);
    d.contribution = Number((((d.weight * attainment) / totalWeight) * 100).toFixed(2));
  }

  return { coverage, penalty: Math.min(0.3, penalty), drivers };
}

export function interestFit(profile: Profile, role: Role): number {
  const picked = new Set(profile.interests);
  if (picked.size === 0) return 0.5;
  const tags = role.interestTags;
  let hits = 0;
  for (const t of tags) if (picked.has(t)) hits++;
  // Jaccard-ish, but asymmetric: covering the role's tags matters more than
  // the student having extra interests.
  const recall = tags.length ? hits / tags.length : 0;
  const precision = hits / picked.size;
  return Math.min(1, 0.72 * recall + 0.28 * precision * 2);
}

function realityFit(profile: Profile, role: Role, coverage: number): number {
  const demand = role.demandIndex / 100;
  const growth = Math.min(1, Math.max(0, role.growth / 45));
  const barrierPenalty = role.entryBarrier === "high" ? 0.18 : role.entryBarrier === "medium" ? 0.07 : 0;
  // A high-barrier role is still a fine recommendation if coverage is already strong.
  const adjustedBarrier = barrierPenalty * (1 - coverage);
  return Math.max(0, Math.min(1, 0.55 * demand + 0.25 * growth + 0.2 - adjustedBarrier));
}

function rationaleFor(
  role: Role,
  coverage: number,
  interest: number,
  strengths: MatchDriver[],
  blockers: MatchDriver[],
  weeks: number,
): string {
  const top = strengths.slice(0, 2).map((s) => s.name);
  const miss = blockers.slice(0, 2).map((s) => s.name);
  const bits: string[] = [];

  if (top.length) bits.push(`your ${top.join(" and ")} already clear the bar`);
  else bits.push(`nothing in your profile clears this role's bar yet`);

  if (interest >= 0.6) bits.push("it lines up with what you said you enjoy");
  else if (interest < 0.35) bits.push("it sits outside your stated interests, so treat it as a stretch option");

  if (miss.length) bits.push(`${miss.join(" and ")} ${miss.length > 1 ? "are" : "is"} what stands between you and interviews`);

  const reach =
    weeks <= 10 ? `You're roughly ${weeks} weeks out at your current pace.` :
    weeks <= 24 ? `Realistically ~${weeks} weeks of focused work away.` :
    `This is a long game — about ${weeks} weeks at your current hours.`;

  return `${bits.join("; ")}. ${reach}`;
}

export function matchRole(profile: Profile, role: Role): RoleMatch {
  const fit = skillFit(profile, role);
  const interest = interestFit(profile, role);
  const reality = realityFit(profile, role, fit.coverage);

  const raw = W_SKILL * fit.coverage + W_INTEREST * interest + W_REALITY * reality;
  const score = Math.max(0, Math.min(100, Math.round((raw - fit.penalty) * 100)));

  const sorted = [...fit.drivers];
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

  // Confidence reflects how much of the requirement vector is actually verified.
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
    components: [
      { label: "Skill fit", score: Number((fit.coverage * 100).toFixed(1)), weight: W_SKILL },
      { label: "Interest fit", score: Number((interest * 100).toFixed(1)), weight: W_INTEREST },
      { label: "Market reality", score: Number((reality * 100).toFixed(1)), weight: W_REALITY },
    ],
    strengths,
    blockers,
    coverage: Number((fit.coverage * 100).toFixed(1)),
    hoursToReady: hours,
    weeksToReady: weeks,
    rationale: rationaleFor(role, fit.coverage, interest, strengths, blockers, weeks),
    confidence,
  };
}

export function rankRoles(profile: Profile, limit = ROLES.length): RoleMatch[] {
  return ROLES.map((r) => matchRole(profile, r))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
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
