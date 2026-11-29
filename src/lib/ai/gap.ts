/**
 * Skill-gap analysis.
 *
 * A gap list sorted by size is useless — the biggest gap is often the least
 * urgent. MargDarshak ranks gaps by *return on hours*:
 *
 *   priority = importance × deficit × demand × blocking × discipline
 *              ────────────────────────────────────────────────────────
 *                          learning-cost (log-damped)
 *
 * `blocking` is what makes the ordering non-obvious and genuinely useful: a
 * skill that unlocks three other required skills is promoted even when its own
 * weight is moderate.
 *
 * ── Calibration note ────────────────────────────────────────────────────────
 * The first version of this formula damped learning cost too aggressively and
 * weighted importance too linearly. Tested against the problem statement's own
 * example ("Target: Full Stack Developer, has HTML/CSS/JS"), it buried **React
 * outside the top 8** behind cheap wins like Git, and floated *Ownership &
 * Initiative* above every technical skill. For a full-stack role, React is the
 * job. Three corrections:
 *
 *   1. importance is super-linear in weight (^1.6) with a bonus for
 *      role-defining skills, so what the role *is* outranks what is merely
 *      cheap;
 *   2. cost damping is gentler (÷22 not ÷8), so a 100-hour core skill isn't
 *      punished into irrelevance;
 *   3. professional/behavioural skills carry a 0.6 factor so they stay in the
 *      plan — they matter — without dominating a technical gap list.
 */

import { resolveRole } from "../roleRegistry";
import { CATEGORY_META, SKILL_BY_ID, prereqClosure, type Skill } from "../data/skills";
import { projectStages, stageFor, type StageProjection } from "./stages";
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

export interface ExistingSkill {
  skillId: string;
  name: string;
  category: string;
  level: number;
  target: number;
  /** How much of this requirement is already satisfied, 0-1. */
  attainment: number;
  verified: boolean;
}

export interface GapAnalysis {
  roleId: string;
  gaps: SkillGap[];
  /** Requirements fully satisfied. */
  met: SkillGap[];
  /**
   * Requirements you've genuinely started — partial credit. The problem
   * statement's own example expects "Existing Skills: Frontend Fundamentals"
   * for a student with HTML/CSS/JS, so a strict met/unmet split under-reports
   * what a student actually has.
   */
  existing: ExistingSkill[];
  /** Human summary of the above, grouped by area. */
  foundationSummary: string;
  totalHours: number;
  criticalCount: number;
  coverage: number;
  /** Weighted denominator — needed to convert hours into coverage points. */
  totalWeight: number;
  stages: StageProjection[];
  stageNow: { id: string; label: string; tagline: string; unlocks: string };
  /** Skills not in the role spec that the student has — transferable assets. */
  transferable: { skillId: string; name: string; level: number; note: string }[];
}

export function analyseGap(profile: Profile, roleId: string): GapAnalysis {
  const role = resolveRole(profile, roleId);
  if (!role) {
    return {
      roleId,
      gaps: [],
      met: [],
      existing: [],
      foundationSummary: "",
      totalHours: 0,
      criticalCount: 0,
      coverage: 0,
      totalWeight: 0,
      stages: [],
      stageNow: { id: "explorer", label: "Explorer", tagline: "", unlocks: "" },
      transferable: [],
    };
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
    // Super-linear in weight, with a bonus for the skills that define the role.
    const importance = Math.pow(weight / 5, 1.6) * (weight >= 4.5 ? 1.25 : 1);
    const disciplineFactor = skill.category === "professional" ? 0.6 : 1;
    const cost = Math.log2(2 + hours / 22);

    const priority =
      hours === 0
        ? 0
        : Number(
            ((importance * disciplineFactor * deficitRatio * demandFactor * blockingFactor * 100) / cost).toFixed(2),
          );

    const row: SkillGap = {
      skillId,
      name: skill.name,
      category: skill.category,
      kind: skill.category === "professional" ? "professional" : "technical",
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

  // Existing foundation: requirements you've genuinely started. Partial credit
  // matters — telling a student with HTML/CSS/JS that they have "no existing
  // skills" for a full-stack role is both wrong and discouraging.
  const existing: ExistingSkill[] = [];
  for (const [skillId, { target }] of required) {
    const skill = SKILL_BY_ID.get(skillId);
    const state = profile.skills[skillId];
    if (!skill || !state || state.level < 20) continue;
    existing.push({
      skillId,
      name: skill.name,
      category: skill.category,
      level: state.level,
      target,
      attainment: Number(Math.min(1, state.level / target).toFixed(2)),
      verified: Boolean(state.verified),
    });
  }
  existing.sort((a, b) => b.attainment - a.attainment || b.level - a.level);

  const coverage = Number(((attained / Math.max(1, totalWeight)) * 100).toFixed(1));
  const stages = projectStages(
    coverage,
    gaps.map((g) => ({ hours: g.hours, weight: g.weight, deficit: g.deficit, target: g.target })),
    totalWeight,
    profile.hoursPerWeek,
  );
  const now = stageFor(coverage);

  return {
    roleId,
    gaps,
    met,
    existing,
    foundationSummary: summariseFoundation(existing),
    totalHours,
    criticalCount: gaps.filter((g) => g.tier === "critical").length,
    coverage,
    totalWeight,
    stages,
    stageNow: { id: now.id, label: now.label, tagline: now.tagline, unlocks: now.unlocks },
    transferable,
  };
}

/** "Frontend fundamentals (HTML & CSS 52, JavaScript 48) and some Git." */
function summariseFoundation(existing: ExistingSkill[]): string {
  if (existing.length === 0) return "Nothing in this role's requirement vector yet — you're starting clean.";
  const byCat = new Map<string, ExistingSkill[]>();
  for (const e of existing) byCat.set(e.category, [...(byCat.get(e.category) ?? []), e]);

  const parts = Array.from(byCat.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, 3)
    .map(([cat, list]) => {
      const label = CATEGORY_META[cat as keyof typeof CATEGORY_META]?.label ?? cat;
      const names = list
        .slice(0, 3)
        .map((e) => `${e.name} ${e.level}`)
        .join(", ");
      return `**${label}** (${names})`;
    });

  return `You already have ${parts.join(", ")}. That's real credit toward this role — it's counted in your readiness score.`;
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
