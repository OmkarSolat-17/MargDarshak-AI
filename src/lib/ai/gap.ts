/**
 * Skill-gap analysis.
 *
 * A gap list sorted by size is useless — the biggest gap is often the least
 * urgent. Trajectory ranks gaps by *return on hours*:
 *
 *   priority = importance × deficit × market-demand × blocking-factor
 *              ────────────────────────────────────────────────────────
 *                          learning-cost (log-damped)
 *
 * `blocking-factor` is what makes the ordering non-obvious and genuinely
 * useful: a skill that unlocks three other required skills gets pushed up the
 * list even if its own weight is moderate.
 */

import { ROLE_BY_ID } from "../data/roles";
import { SKILL_BY_ID, prereqClosure, type Skill } from "../data/skills";
import type { GapTier, Profile, SkillGap } from "../types";

function tierFor(weight: number, deficitRatio: number): GapTier {
  if (weight >= 4 && deficitRatio >= 0.3) return "critical";
  if (weight >= 4 || deficitRatio >= 0.45) return "important";
  return "polish";
}

function hoursFor(skill: Skill, current: number, target: number): number {
  const deficit = Math.max(0, target - current);
  if (deficit <= 0) return 0;
  const fraction = deficit / 70;
  const difficulty = 1 + Math.max(0, (target - 55) / 100);
  return Math.round(skill.hours * fraction * difficulty);
}

export interface GapAnalysis {
  roleId: string;
  gaps: SkillGap[];
  met: SkillGap[];
  totalHours: number;
  criticalCount: number;
  coverage: number;
  /** Skills not in the role spec that the student has — transferable assets. */
  transferable: { skillId: string; name: string; level: number; note: string }[];
}

export function analyseGap(profile: Profile, roleId: string): GapAnalysis {
  const role = ROLE_BY_ID.get(roleId);
  if (!role) {
    return { roleId, gaps: [], met: [], totalHours: 0, criticalCount: 0, coverage: 0, transferable: [] };
  }

  const required = new Map<string, { weight: number; target: number }>();
  for (const req of role.skills) required.set(req.skillId, { weight: req.weight, target: req.target });

  // Pull in unmet prerequisites of required skills as implicit requirements.
  for (const req of role.skills) {
    for (const p of prereqClosure(req.skillId)) {
      if (required.has(p)) continue;
      const cur = profile.skills[p]?.level ?? 0;
      if (cur < 55) required.set(p, { weight: Math.max(2, req.weight - 1.5), target: 60 });
    }
  }

  // How many *other* required skills does each skill unlock?
  const unlocks = new Map<string, number>();
  for (const [skillId] of required) {
    for (const p of prereqClosure(skillId)) {
      if (required.has(p)) unlocks.set(p, (unlocks.get(p) ?? 0) + 1);
    }
  }

  const gaps: SkillGap[] = [];
  const met: SkillGap[] = [];

  for (const [skillId, { weight, target }] of required) {
    const skill = SKILL_BY_ID.get(skillId);
    if (!skill) continue;
    const state = profile.skills[skillId];
    const current = state?.level ?? 0;
    const deficit = Math.max(0, target - current);
    const deficitRatio = deficit / Math.max(1, target);
    const hours = hoursFor(skill, current, target);

    const blockedBy = skill.prereqs.filter((p) => (profile.skills[p]?.level ?? 0) < 45);
    const unlockCount = unlocks.get(skillId) ?? 0;
    const blockingFactor = 1 + Math.min(0.9, unlockCount * 0.22);
    const demandFactor = 0.55 + 0.45 * skill.demand;
    const cost = Math.log2(2 + hours / 8);

    const priority =
      hours === 0
        ? 0
        : Number((((weight / 5) * deficitRatio * demandFactor * blockingFactor * 100) / cost).toFixed(2));

    const row: SkillGap = {
      skillId,
      name: skill.name,
      category: skill.category,
      weight,
      current,
      target,
      deficit,
      hours,
      priority,
      tier: tierFor(weight, deficitRatio),
      verified: Boolean(state?.verified),
      blockedBy,
      why: buildWhy(skill, weight, unlockCount, blockedBy.length, deficit, role.title),
    };

    if (deficit <= 0) met.push(row);
    else gaps.push(row);
  }

  gaps.sort((a, b) => b.priority - a.priority);
  met.sort((a, b) => b.weight - a.weight);

  const totalHours = gaps.reduce((s, g) => s + g.hours, 0);
  const totalWeight = Array.from(required.values()).reduce((s, r) => s + r.weight, 0);
  let attained = 0;
  for (const [skillId, { weight, target }] of required) {
    const cur = profile.skills[skillId]?.level ?? 0;
    attained += weight * Math.min(1, cur / target);
  }

  // Transferable: strong skills the role doesn't ask for.
  const transferable = Object.values(profile.skills)
    .filter((s) => s.level >= 55 && !required.has(s.skillId))
    .sort((a, b) => b.level - a.level)
    .slice(0, 6)
    .map((s) => {
      const skill = SKILL_BY_ID.get(s.skillId);
      return {
        skillId: s.skillId,
        name: skill?.name ?? s.skillId,
        level: s.level,
        note: transferNote(skill, role.title),
      };
    });

  return {
    roleId,
    gaps,
    met,
    totalHours,
    criticalCount: gaps.filter((g) => g.tier === "critical").length,
    coverage: Number(((attained / Math.max(1, totalWeight)) * 100).toFixed(1)),
    transferable,
  };
}

function buildWhy(
  skill: Skill,
  weight: number,
  unlocks: number,
  blockedByCount: number,
  deficit: number,
  roleTitle: string,
): string {
  const parts: string[] = [];
  if (weight >= 4.5) parts.push(`Non-negotiable for ${roleTitle} — screens filter on it`);
  else if (weight >= 3.5) parts.push(`Expected at entry level for ${roleTitle}`);
  else parts.push(`Differentiator rather than a gate`);

  if (unlocks > 0) parts.push(`unlocks ${unlocks} other required skill${unlocks > 1 ? "s" : ""}`);
  if (blockedByCount > 0) parts.push(`has ${blockedByCount} unmet prerequisite${blockedByCount > 1 ? "s" : ""} to clear first`);
  if (deficit >= 50) parts.push("you're starting close to zero here");
  else if (deficit <= 15) parts.push("you're almost there");

  return `${parts.join(" · ")}.`;
}

function transferNote(skill: Skill | undefined, roleTitle: string): string {
  if (!skill) return "";
  switch (skill.category) {
    case "professional":
      return `Rare in junior ${roleTitle} candidates — lead with it in interviews.`;
    case "data":
      return `Gives you an analytical edge most ${roleTitle} applicants don't have.`;
    case "ai":
      return `AI literacy is a differentiator in almost every ${roleTitle} loop right now.`;
    case "design":
      return `Design sense makes your ${roleTitle} work read as more senior.`;
    case "product":
      return `Product context is what separates a coder from an engineer.`;
    default:
      return `Not required, but it widens the set of teams that will take you.`;
  }
}

/**
 * Compare the student against two roles at once — the "should I pivot?"
 * question, answered with hours rather than vibes.
 */
export function compareRoles(profile: Profile, roleA: string, roleB: string) {
  const a = analyseGap(profile, roleA);
  const b = analyseGap(profile, roleB);
  const aSkills = new Set(a.gaps.map((g) => g.skillId));
  const shared = b.gaps.filter((g) => aSkills.has(g.skillId));
  return {
    a,
    b,
    sharedGapHours: shared.reduce((s, g) => s + g.hours, 0),
    sharedGaps: shared.map((g) => g.name),
    cheaper: a.totalHours <= b.totalHours ? roleA : roleB,
    deltaHours: Math.abs(a.totalHours - b.totalHours),
  };
}
