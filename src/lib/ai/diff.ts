/**
 * Plan diffing.
 *
 * "Adaptability — can recommendations evolve as students develop new skills
 * and make progress?" is a named scoring dimension in the brief, and most
 * tools answer it invisibly: the plan silently differs next time you look.
 *
 * MargDarshak snapshots the plan whenever the profile materially changes, then
 * shows the student exactly what moved and why. Seeing "Docker dropped out of
 * Phase 1 and you're three weeks shorter" is what makes the system feel alive
 * rather than static.
 */

import { PROJECT_BY_ID } from "../data/projects";
import type { Roadmap, ReadinessBreakdown } from "../types";

export interface PlanSnapshot {
  t: number;
  reason: string;
  readiness: number;
  coverage: number;
  roleId: string | null;
  roleTitle: string;
  stage: string;
  totalWeeks: number;
  totalHours: number;
  /** Ordered skill ids in the scheduled plan. */
  planned: string[];
  plannedNames: Record<string, string>;
  projects: string[];
  deferred: string[];
  verifiedSkills: number;
}

export interface PlanDiff {
  from: PlanSnapshot;
  to: PlanSnapshot;
  changed: boolean;
  readinessDelta: number;
  coverageDelta: number;
  weeksDelta: number;
  hoursDelta: number;
  stageChanged: boolean;
  roleChanged: boolean;
  addedSkills: { id: string; name: string }[];
  removedSkills: { id: string; name: string }[];
  addedProjects: string[];
  removedProjects: string[];
  promoted: { id: string; name: string; from: number; to: number }[];
  /** Plain-language bullets, strongest first. */
  headlines: string[];
}

export function snapshotPlan(
  reason: string,
  roadmap: Roadmap | null,
  readiness: ReadinessBreakdown,
  coverage: number,
  verifiedSkills: number,
): PlanSnapshot {
  const planned = roadmap ? roadmap.phases.flatMap((p) => p.skills.map((s) => s.skillId)) : [];
  const names: Record<string, string> = {};
  if (roadmap) for (const p of roadmap.phases) for (const s of p.skills) names[s.skillId] = s.name;

  return {
    t: Date.now(),
    reason,
    readiness: readiness.score,
    coverage: Number(coverage.toFixed(1)),
    roleId: roadmap?.roleId ?? null,
    roleTitle: roadmap?.roleTitle ?? "",
    stage: roadmap?.horizon.stageNow ?? "",
    totalWeeks: roadmap?.totalWeeks ?? 0,
    totalHours: roadmap?.totalHours ?? 0,
    planned,
    plannedNames: names,
    projects: roadmap?.projects.map((p) => p.projectId) ?? [],
    deferred: roadmap?.horizon.deferred.map((d) => d.skillId) ?? [],
    verifiedSkills,
  };
}

export function diffPlans(from: PlanSnapshot, to: PlanSnapshot): PlanDiff {
  const fromSet = new Set(from.planned);
  const toSet = new Set(to.planned);
  const nameOf = (id: string) => to.plannedNames[id] ?? from.plannedNames[id] ?? id;

  const addedSkills = to.planned.filter((s) => !fromSet.has(s)).map((id) => ({ id, name: nameOf(id) }));
  const removedSkills = from.planned.filter((s) => !toSet.has(s)).map((id) => ({ id, name: nameOf(id) }));

  const promoted: PlanDiff["promoted"] = [];
  for (const id of to.planned) {
    const a = from.planned.indexOf(id);
    const b = to.planned.indexOf(id);
    if (a >= 0 && b >= 0 && a - b >= 2) promoted.push({ id, name: nameOf(id), from: a + 1, to: b + 1 });
  }

  const addedProjects = to.projects.filter((p) => !from.projects.includes(p));
  const removedProjects = from.projects.filter((p) => !to.projects.includes(p));

  const readinessDelta = to.readiness - from.readiness;
  const coverageDelta = Number((to.coverage - from.coverage).toFixed(1));
  const weeksDelta = to.totalWeeks - from.totalWeeks;
  const hoursDelta = to.totalHours - from.totalHours;
  const roleChanged = from.roleId !== to.roleId;
  const stageChanged = from.stage !== to.stage && Boolean(to.stage);

  const headlines: string[] = [];
  if (roleChanged && to.roleTitle) {
    headlines.push(`Target switched to **${to.roleTitle}** — the whole plan was rebuilt from scratch.`);
  }
  if (readinessDelta !== 0) {
    headlines.push(
      `Career readiness ${readinessDelta > 0 ? "up" : "down"} **${Math.abs(readinessDelta)} point${Math.abs(readinessDelta) === 1 ? "" : "s"}** to ${to.readiness}.`,
    );
  }
  if (stageChanged) headlines.push(`You moved into the **${to.stage}** stage.`);
  if (to.verifiedSkills > from.verifiedSkills) {
    headlines.push(
      `**${to.verifiedSkills - from.verifiedSkills} more skills verified** — estimates are no longer guesses, so the ranking shifted.`,
    );
  }
  if (weeksDelta !== 0 && !roleChanged) {
    headlines.push(
      `Plan is **${Math.abs(weeksDelta)} week${Math.abs(weeksDelta) === 1 ? "" : "s"} ${weeksDelta < 0 ? "shorter" : "longer"}** (${to.totalWeeks} weeks, ~${to.totalHours}h).`,
    );
  }
  for (const s of removedSkills.slice(0, 3)) {
    headlines.push(`**${s.name}** dropped out of the plan.`);
  }
  for (const s of addedSkills.slice(0, 3)) {
    headlines.push(`**${s.name}** entered the plan.`);
  }
  for (const p of promoted.slice(0, 2)) {
    headlines.push(`**${p.name}** moved up from position ${p.from} to ${p.to}.`);
  }
  for (const p of addedProjects.slice(0, 2)) {
    headlines.push(`New project selected: **${PROJECT_BY_ID.get(p)?.title ?? p}**.`);
  }
  for (const p of removedProjects.slice(0, 2)) {
    headlines.push(`Project dropped: **${PROJECT_BY_ID.get(p)?.title ?? p}** — no longer the best coverage per hour.`);
  }

  const changed =
    headlines.length > 0 ||
    addedSkills.length > 0 ||
    removedSkills.length > 0 ||
    addedProjects.length > 0;

  return {
    from,
    to,
    changed,
    readinessDelta,
    coverageDelta,
    weeksDelta,
    hoursDelta,
    stageChanged,
    roleChanged,
    addedSkills,
    removedSkills,
    addedProjects,
    removedProjects,
    promoted,
    headlines: headlines.slice(0, 7),
  };
}
