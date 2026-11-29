/**
 * Roadmap generation.
 *
 * This is the part of the product that is actually hard, and the part most
 * "AI career platforms" fake with a bulleted list. Four steps:
 *
 *  1. SELECT   — take the prioritised gaps for the target role.
 *  2. ORDER    — topologically sort them over the skill prerequisite DAG, so
 *                you are never told to learn Kubernetes before Docker. Ties
 *                are broken by priority (return on hours).
 *  3. SCHEDULE — pack the ordered skills into weeks against the student's real
 *                availability, reserving a fixed share of each week for
 *                building rather than consuming.
 *  4. PROVE    — choose portfolio projects by greedy weighted set-cover: the
 *                fewest projects that exercise the most high-priority gap
 *                skills per hour, placed in the phase where their own
 *                prerequisites are satisfied.
 *
 * Output is deterministic and explainable. An LLM, when a key is configured,
 * only rewrites the narrative prose — it never invents the plan.
 */

import { ROLE_BY_ID } from "../data/roles";
import { SKILL_BY_ID, skillDepth, type Skill } from "../data/skills";
import { PROJECTS, type ProjectIdea } from "../data/projects";
import { resourcesForSkill } from "../data/resources";
import { analyseGap } from "./gap";
import type {
  PlanPhase,
  PlanSkill,
  PlannedProject,
  Profile,
  Roadmap,
  SkillGap,
  WeekPlan,
} from "../types";

/** Share of weekly hours reserved for building, not studying. */
const BUILD_SHARE = 0.35;

/**
 * The narrative arc of a plan. Titles are generated from the phase's actual
 * contents rather than hard-coded, so a phase never claims to be about
 * "foundations" while teaching Kubernetes.
 */
const PHASE_ARC = [
  { stage: "Unblock", outcome: "The prerequisites are no longer in your way — everything after this is reachable." },
  { stage: "Build Depth", outcome: "Your resume survives a keyword screen and a first technical conversation." },
  { stage: "Ship Proof", outcome: "You have artefacts a stranger can verify, instead of claims they have to trust." },
  { stage: "Harden", outcome: "You can defend your decisions out loud, under questioning, on a clock." },
];

interface Node {
  gap: SkillGap;
  skill: Skill;
  depth: number;
}

/** Kahn's algorithm with a priority tie-break. */
function topoOrder(nodes: Node[]): Node[] {
  const byId = new Map(nodes.map((n) => [n.gap.skillId, n]));
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const n of nodes) {
    indegree.set(n.gap.skillId, 0);
  }
  for (const n of nodes) {
    for (const p of n.skill.prereqs) {
      if (!byId.has(p)) continue; // prerequisite already satisfied
      indegree.set(n.gap.skillId, (indegree.get(n.gap.skillId) ?? 0) + 1);
      dependents.set(p, [...(dependents.get(p) ?? []), n.gap.skillId]);
    }
  }

  const ready = nodes.filter((n) => (indegree.get(n.gap.skillId) ?? 0) === 0);
  const out: Node[] = [];
  const emitted = new Set<string>();

  // Kahn guarantees prerequisite correctness no matter how we order `ready`,
  // so we're free to sort it by return-on-hours and let depth break ties.
  // (Sorting by depth first buried high-priority skills behind cheap shallow ones.)
  const pick = () =>
    ready.sort((a, b) => {
      const d = b.gap.priority - a.gap.priority;
      if (Math.abs(d) > 0.5) return d;
      return a.depth - b.depth;
    });

  while (ready.length) {
    pick();
    const n = ready.shift()!;
    if (emitted.has(n.gap.skillId)) continue;
    emitted.add(n.gap.skillId);
    out.push(n);
    for (const dep of dependents.get(n.gap.skillId) ?? []) {
      const d = (indegree.get(dep) ?? 0) - 1;
      indegree.set(dep, d);
      if (d === 0) {
        const node = byId.get(dep);
        if (node && !emitted.has(dep)) ready.push(node);
      }
    }
  }

  // Cycle safety net: append anything left, highest priority first.
  for (const n of nodes) {
    if (!emitted.has(n.gap.skillId)) out.push(n);
  }
  return out;
}

/**
 * Greedy weighted set-cover. At each step pick the project with the best
 * (uncovered priority mass × portfolio value) / hours ratio.
 */
function selectProjects(
  gaps: SkillGap[],
  roleId: string,
  budgetHours: number,
  max = 4,
): { project: ProjectIdea; covered: string[]; share: number }[] {
  const priorityOf = new Map(gaps.map((g) => [g.skillId, g.priority]));
  const totalMass = gaps.reduce((s, g) => s + g.priority, 0) || 1;
  const uncovered = new Set(gaps.map((g) => g.skillId));
  const chosen: { project: ProjectIdea; covered: string[]; share: number }[] = [];
  const used = new Set<string>();
  let spent = 0;

  while (chosen.length < max) {
    let best: { p: ProjectIdea; covered: string[]; mass: number; ratio: number } | null = null;

    for (const p of PROJECTS) {
      if (used.has(p.id)) continue;
      if (spent + p.hours > budgetHours * 1.25) continue;
      const covered = p.skills.filter((s) => uncovered.has(s));
      if (covered.length === 0) continue;
      const mass = covered.reduce((s, id) => s + (priorityOf.get(id) ?? 0), 0);
      // A project built for a different role can still cover gaps, but it
      // signals much less to a reviewer hiring for *this* one.
      const roleBonus = p.roles.includes(roleId) ? 1.5 : 0.35;
      const ratio = (mass * (0.65 + p.portfolioValue * 0.12) * roleBonus) / Math.max(8, p.hours);
      if (!best || ratio > best.ratio) best = { p, covered, mass, ratio };
    }

    if (!best || best.mass <= 0) break;
    used.add(best.p.id);
    spent += best.p.hours;
    for (const s of best.covered) uncovered.delete(s);
    chosen.push({
      project: best.p,
      covered: best.covered,
      share: Number(((best.mass / totalMass) * 100).toFixed(1)),
    });
  }

  return chosen;
}

function phaseTaskLabel(skill: Skill, kind: WeekPlan["tasks"][number]["kind"]): string {
  switch (kind) {
    case "learn":
      return `Study ${skill.name} — work through the primary resource, take notes you'd be willing to publish`;
    case "practice":
      return `Drill ${skill.name} — do the exercises, break something, fix it`;
    case "build":
      return `Apply ${skill.name} in the active project`;
    case "prove":
      return `Write up what you learned about ${skill.name} (README section or short post)`;
  }
}

export function generateRoadmap(profile: Profile, roleId: string): Roadmap {
  const role = ROLE_BY_ID.get(roleId);
  const analysis = analyseGap(profile, roleId);
  const hoursPerWeek = Math.max(2, profile.hoursPerWeek);

  const nodes: Node[] = analysis.gaps
    .filter((g) => g.hours > 0)
    .map((g) => {
      const skill = SKILL_BY_ID.get(g.skillId)!;
      return { gap: g, skill, depth: skillDepth(g.skillId) };
    })
    .filter((n) => Boolean(n.skill));

  const ordered = topoOrder(nodes);

  // ------------------------------------------------------------- budgeting
  const horizonHours = hoursPerWeek * profile.horizonWeeks;
  const learnCapacity = horizonHours * (1 - BUILD_SHARE);

  // Keep the plan honest: if the horizon can't fit everything, cut from the
  // bottom of the priority list rather than silently compressing.
  const scheduled: Node[] = [];
  let learnHours = 0;
  const deferred: Node[] = [];
  for (const n of ordered) {
    if (learnHours + n.gap.hours <= learnCapacity * 1.08) {
      scheduled.push(n);
      learnHours += n.gap.hours;
    } else {
      deferred.push(n);
    }
  }
  // Always keep at least the top 5 priorities even on a tiny horizon.
  if (scheduled.length < Math.min(5, ordered.length)) {
    for (const n of ordered.slice(0, Math.min(5, ordered.length))) {
      if (!scheduled.includes(n)) {
        scheduled.push(n);
        learnHours += n.gap.hours;
      }
    }
  }

  // --------------------------------------------------------------- phases
  const phaseCount = Math.min(PHASE_ARC.length, Math.max(2, Math.ceil(scheduled.length / 3)));
  const perPhase = learnHours / phaseCount;
  const phases: PlanPhase[] = [];
  let bucket: Node[] = [];
  let bucketHours = 0;

  const flush = () => {
    if (!bucket.length) return;
    const arc = PHASE_ARC[Math.min(phases.length, PHASE_ARC.length - 1)];
    const headline = bucket
      .slice()
      .sort((a, b) => b.gap.priority - a.gap.priority)
      .slice(0, 2)
      .map((n) => n.gap.name);
    const criticals = bucket.filter((n) => n.gap.tier === "critical");
    const goal =
      criticals.length > 0
        ? `Take ${criticals
            .slice(0, 3)
            .map((n) => `${n.gap.name} ${n.gap.current}→${n.gap.target}`)
            .join(", ")}. ${criticals.length > 3 ? `Plus ${criticals.length - 3} more critical gaps. ` : ""}These are the ones a screener filters on.`
        : `Lift ${bucket
            .slice(0, 3)
            .map((n) => `${n.gap.name} ${n.gap.current}→${n.gap.target}`)
            .join(", ")} to the hiring bar.`;

    phases.push({
      index: phases.length,
      title: `${arc.stage} — ${headline.join(" · ")}`,
      goal,
      outcome: arc.outcome,
      startWeek: 0,
      endWeek: 0,
      hours: Math.round(bucketHours),
      skills: bucket.map<PlanSkill>((n) => ({
        skillId: n.gap.skillId,
        name: n.gap.name,
        category: n.gap.category,
        fromLevel: n.gap.current,
        toLevel: n.gap.target,
        hours: n.gap.hours,
        tier: n.gap.tier,
        isPrereq: !role?.skills.some((s) => s.skillId === n.gap.skillId),
        resources: resourcesForSkill(n.gap.skillId, 3),
      })),
      projectIds: [],
    });
    bucket = [];
    bucketHours = 0;
  };

  for (const n of scheduled) {
    bucket.push(n);
    bucketHours += n.gap.hours;
    if (bucketHours >= perPhase && phases.length < phaseCount - 1) flush();
  }
  flush();

  // Week boundaries, including the build reservation.
  let cursor = 1;
  for (const ph of phases) {
    const phaseTotal = ph.hours / (1 - BUILD_SHARE);
    const weeks = Math.max(1, Math.round(phaseTotal / hoursPerWeek));
    ph.startWeek = cursor;
    ph.endWeek = cursor + weeks - 1;
    cursor += weeks;
  }
  const totalWeeks = Math.max(1, cursor - 1);

  // ------------------------------------------------------------- projects
  const buildBudget = totalWeeks * hoursPerWeek * BUILD_SHARE;
  const picks = selectProjects(analysis.gaps, roleId, buildBudget, 4);

  // Earliest phase at which the project is *startable* — you only need ~40% of
  // its skills taught, because the rest is learned by building it.
  const earliestFor = (covered: string[]) => {
    for (let p = 0; p < phases.length; p++) {
      const taught = new Set(phases.slice(0, p + 1).flatMap((ph) => ph.skills.map((s) => s.skillId)));
      const hit = covered.filter((s) => taught.has(s)).length;
      if (hit >= Math.max(1, Math.ceil(covered.length * 0.4))) return p;
    }
    return phases.length - 1;
  };

  const perPhaseCap = Math.max(1, Math.ceil(picks.length / Math.max(1, phases.length)));
  const planned: PlannedProject[] = picks
    .map((pick) => ({ pick, earliest: earliestFor(pick.covered) }))
    .sort((a, b) => a.earliest - b.earliest || b.pick.share - a.pick.share)
    .map(({ pick, earliest }) => {
      // Slide forward to the first phase with room, then backfill if all full.
      let target = earliest;
      while (target < phases.length - 1 && phases[target].projectIds.length >= perPhaseCap) target++;
      if (phases[target].projectIds.length >= perPhaseCap) {
        for (let q = 0; q < phases.length; q++) {
          if (phases[q].projectIds.length < perPhaseCap) {
            target = q;
            break;
          }
        }
      }
      phases[target]?.projectIds.push(pick.project.id);
      return {
        projectId: pick.project.id,
        phaseIndex: target,
        coveredSkills: pick.covered,
        coverageShare: pick.share,
        hours: pick.project.hours,
      };
    })
    .sort((a, b) => a.phaseIndex - b.phaseIndex);

  // ---------------------------------------------------------------- weeks
  const weeks: WeekPlan[] = [];
  for (const ph of phases) {
    const span = ph.endWeek - ph.startWeek + 1;
    const skillQueue = [...ph.skills];
    let remaining = skillQueue.map((s) => ({ id: s.skillId, name: s.name, hours: s.hours }));

    for (let w = 0; w < span; w++) {
      const weekNo = ph.startWeek + w;
      const learnBudget = hoursPerWeek * (1 - BUILD_SHARE);
      const tasks: WeekPlan["tasks"] = [];
      const focus: string[] = [];
      let used = 0;

      while (used < learnBudget - 0.5 && remaining.length) {
        const head = remaining[0];
        const take = Math.min(head.hours, learnBudget - used);
        const skill = SKILL_BY_ID.get(head.id)!;
        focus.push(head.id);
        tasks.push({
          id: `w${weekNo}-${head.id}-learn`,
          label: phaseTaskLabel(skill, w % 2 === 0 ? "learn" : "practice"),
          hours: Number(take.toFixed(1)),
          kind: w % 2 === 0 ? "learn" : "practice",
        });
        head.hours -= take;
        used += take;
        if (head.hours <= 0.4) remaining.shift();
      }

      const activeProject = ph.projectIds[0];
      if (activeProject) {
        const proj = PROJECTS.find((p) => p.id === activeProject);
        tasks.push({
          id: `w${weekNo}-build`,
          label: proj ? `Build: ${proj.title} — next deliverable` : "Project work",
          hours: Number((hoursPerWeek * BUILD_SHARE).toFixed(1)),
          kind: "build",
        });
      } else {
        tasks.push({
          id: `w${weekNo}-prove`,
          label: "Ship something small and write it up — a script, a PR, a teardown",
          hours: Number((hoursPerWeek * BUILD_SHARE).toFixed(1)),
          kind: "prove",
        });
      }

      weeks.push({
        week: weekNo,
        focusSkillIds: Array.from(new Set(focus)),
        hours: Number(hoursPerWeek.toFixed(1)),
        tasks,
      });
      remaining = remaining.filter((r) => r.hours > 0.4);
    }
  }

  // ------------------------------------------------------------- critical path
  const criticalPath = ordered
    .filter((n) => n.gap.tier === "critical" || n.gap.blockedBy.length === 0)
    .slice(0, 8)
    .map((n) => n.gap.skillId);

  const totalHours = Math.round(scheduled.reduce((s, n) => s + n.gap.hours, 0) / (1 - BUILD_SHARE));

  const narrative = buildNarrative({
    profile,
    roleTitle: role?.title ?? roleId,
    totalWeeks,
    totalHours,
    hoursPerWeek,
    phases,
    projects: planned,
    deferred: deferred.map((d) => d.gap.name),
    criticalCount: analysis.criticalCount,
    coverage: analysis.coverage,
  });

  return {
    roleId,
    roleTitle: role?.title ?? roleId,
    generatedAt: Date.now(),
    hoursPerWeek,
    totalHours,
    totalWeeks,
    phases,
    projects: planned,
    criticalPath,
    weeks,
    narrative,
  };
}

function buildNarrative(ctx: {
  profile: Profile;
  roleTitle: string;
  totalWeeks: number;
  totalHours: number;
  hoursPerWeek: number;
  phases: PlanPhase[];
  projects: PlannedProject[];
  deferred: string[];
  criticalCount: number;
  coverage: number;
}): string {
  const name = ctx.profile.name?.split(" ")[0] || "there";
  const first = ctx.phases[0]?.skills.slice(0, 3).map((s) => s.name).join(", ") ?? "the fundamentals";
  const lines: string[] = [];

  lines.push(
    `**${name}, here is the honest version.** You currently cover **${ctx.coverage}%** of what a ${ctx.roleTitle} is hired on, with **${ctx.criticalCount} critical gap${ctx.criticalCount === 1 ? "" : "s"}** standing between you and a first-round interview.`,
  );
  lines.push(
    `At **${ctx.hoursPerWeek} hours a week**, closing those gaps is roughly **${ctx.totalHours} hours over ${ctx.totalWeeks} weeks**. That estimate assumes ${Math.round(BUILD_SHARE * 100)}% of every week goes into building rather than watching — the ratio is the part most students get wrong.`,
  );
  lines.push(
    `We start with ${first}, not because they're the biggest gaps, but because the rest of the plan is blocked until they're in place.`,
  );
  if (ctx.projects.length) {
    lines.push(
      `Across the plan you ship **${ctx.projects.length} portfolio project${ctx.projects.length === 1 ? "" : "s"}**, chosen so that together they exercise the maximum share of your gap list — not four tutorials that prove the same thing four times.`,
    );
  }
  if (ctx.deferred.length) {
    lines.push(
      `**Deliberately deferred:** ${ctx.deferred.slice(0, 5).join(", ")}${ctx.deferred.length > 5 ? `, +${ctx.deferred.length - 5} more` : ""}. They don't fit your ${ctx.profile.horizonWeeks}-week horizon and they aren't what's blocking you. Extend the horizon or raise your weekly hours if you want them in.`,
    );
  }
  return lines.join("\n\n");
}

/** Markdown export — students actually want this in Notion. */
export function roadmapToMarkdown(roadmap: Roadmap, profile: Profile): string {
  const out: string[] = [];
  out.push(`# ${roadmap.roleTitle} Roadmap — ${profile.name || "Trajectory"}`);
  out.push(
    `_Generated ${new Date(roadmap.generatedAt).toLocaleDateString("en-IN")} · ${roadmap.hoursPerWeek} hrs/week · ${roadmap.totalWeeks} weeks · ~${roadmap.totalHours} hours_`,
  );
  out.push("");
  out.push(roadmap.narrative.replace(/\*\*/g, "**"));
  out.push("");

  for (const ph of roadmap.phases) {
    out.push(`## Phase ${ph.index + 1}: ${ph.title}  (Weeks ${ph.startWeek}–${ph.endWeek})`);
    out.push(`**Goal.** ${ph.goal}`);
    out.push(`**You'll know it worked when.** ${ph.outcome}`);
    out.push("");
    out.push("| Skill | Now → Target | Hours | Tier | Start here |");
    out.push("| --- | --- | --- | --- | --- |");
    for (const s of ph.skills) {
      const res = s.resources[0];
      out.push(
        `| ${s.name}${s.isPrereq ? " _(prereq)_" : ""} | ${s.fromLevel} → ${s.toLevel} | ${s.hours}h | ${s.tier} | ${res ? `[${res.title}](${res.url})` : "—"} |`,
      );
    }
    if (ph.projectIds.length) {
      out.push("");
      for (const pid of ph.projectIds) {
        const proj = PROJECTS.find((p) => p.id === pid);
        if (!proj) continue;
        out.push(`### 🛠 Project: ${proj.title} (~${proj.hours}h)`);
        out.push(proj.summary);
        out.push("");
        out.push(proj.deliverables.map((d) => `- [ ] ${d}`).join("\n"));
      }
    }
    out.push("");
  }

  out.push("## Week-by-week");
  out.push("");
  for (const w of roadmap.weeks) {
    out.push(`**Week ${w.week}** — ${w.hours}h`);
    for (const t of w.tasks) out.push(`- [ ] (${t.hours}h) ${t.label}`);
    out.push("");
  }
  out.push("---");
  out.push("_Generated by Trajectory — AI Career Development OS._");
  return out.join("\n");
}
