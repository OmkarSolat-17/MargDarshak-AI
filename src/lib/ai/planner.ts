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

import { resolveRole } from "../roleRegistry";
import { SKILL_BY_ID, skillDepth, type Skill } from "../data/skills";
import { PROJECTS, type ProjectIdea } from "../data/projects";
import { resourcesForSkill } from "../data/resources";
import { analyseGap } from "./gap";
import { stageAtHorizon } from "./stages";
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

/**
 * Kahn's algorithm with a priority tie-break.
 *
 * Edges come from `gap.blockedBy`, not from the raw prerequisite list. The
 * difference matters: a student sitting at JavaScript 46 still has JavaScript
 * in their *gap* list (the role wants 75), but they are perfectly capable of
 * starting React. Treating every unfinished prerequisite as a hard block
 * produced plans that spent nine weeks on SQL and deferred React, Git and REST
 * APIs — the three things the role is actually about.
 */
function topoOrder(nodes: Node[]): Node[] {
  const byId = new Map(nodes.map((n) => [n.gap.skillId, n]));
  const indegree = new Map<string, number>();
  const dependents = new Map<string, string[]>();

  for (const n of nodes) {
    indegree.set(n.gap.skillId, 0);
  }
  for (const n of nodes) {
    for (const p of n.gap.blockedBy) {
      if (!byId.has(p)) continue; // genuinely blocking prerequisite not in plan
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
  const role = resolveRole(profile, roleId);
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

  // Fill the available capacity with the most valuable *reachable* work.
  //
  // A straight walk down the topological order is wrong here: it lets one
  // expensive early skill (57h of SQL) swallow the whole budget while better
  // items behind it get deferred. Instead this is a precedence-constrained
  // greedy knapsack — repeatedly take the highest-priority gap whose blockers
  // are already met or already scheduled, and that still fits.
  //
  // Two refinements that matter a lot on short horizons:
  //   · partial progress — a 109-hour React gap with 60 hours left is
  //     scheduled as "React to level 55", not dropped entirely. Real students
  //     make partial progress; pretending otherwise wastes the budget.
  //   · skip-and-continue — an item that doesn't fit doesn't end the loop.
  // ---- unlock-aware scheduling score -------------------------------------
  // `gap.priority` answers "how valuable is closing this gap?". Scheduling
  // needs a different question: "how valuable is closing this gap *now*?"
  //
  // Programming Fundamentals scored 24 on its own — a small deficit on a
  // cheap skill — while sitting in front of Git (87), API Design (53) and
  // REST APIs (102). Ranked on its own merit it got picked last and the whole
  // downstream chain fell outside the horizon. So each node also carries a
  // discounted sum of everything it unblocks, which is the standard critical-
  // path heuristic from job-shop scheduling.
  const dependentsOf = new Map<string, string[]>();
  for (const n of ordered) {
    for (const b of n.gap.blockedBy) {
      if (!ordered.some((x) => x.gap.skillId === b)) continue;
      dependentsOf.set(b, [...(dependentsOf.get(b) ?? []), n.gap.skillId]);
    }
  }
  const priorityOfNode = new Map(ordered.map((n) => [n.gap.skillId, n.gap.priority]));
  const UNLOCK_DISCOUNT = 0.6;
  const unlockMemo = new Map<string, number>();
  const unlockValue = (id: string, seen = new Set<string>()): number => {
    if (unlockMemo.has(id)) return unlockMemo.get(id)!;
    if (seen.has(id)) return 0;
    seen.add(id);
    let sum = 0;
    for (const dep of dependentsOf.get(id) ?? []) {
      sum += UNLOCK_DISCOUNT * ((priorityOfNode.get(dep) ?? 0) + unlockValue(dep, seen));
    }
    unlockMemo.set(id, sum);
    return sum;
  };
  const schedScore = new Map(
    ordered.map((n) => [n.gap.skillId, n.gap.priority + unlockValue(n.gap.skillId)]),
  );

  const topoRank = new Map(ordered.map((n, i) => [n.gap.skillId, i]));
  const remainingPool = [...ordered];
  const scheduled: Node[] = [];
  const partials = new Map<string, { hours: number; toLevel: number }>();
  const scheduledIds = new Set<string>();
  let learnHours = 0;
  const capacity = learnCapacity * 1.08;
  /** Below this, starting a skill isn't worth a calendar slot. */
  const MIN_USEFUL_HOURS = 10;
  /**
   * No single skill may eat more than this share of a horizon. On a 12-week
   * budget, driving Python from 44 to its full target of 80 consumed 60% of
   * the plan and left no room for the data and ML work that actually defines
   * the role. Breadth beats depth when time is short — and it matches how the
   * problem statement's own 12-week example is shaped (four 3-week blocks
   * across four different areas, not one skill taken to mastery).
   */
  const maxPerSkill = Math.max(MIN_USEFUL_HOURS * 1.5, learnCapacity * 0.35);

  const blockersSatisfied = (n: Node) =>
    n.gap.blockedBy.every((b) => scheduledIds.has(b) || !remainingPool.some((x) => x.gap.skillId === b));

  for (;;) {
    const available = remainingPool
      .filter(blockersSatisfied)
      .sort(
        (a, b) =>
          (schedScore.get(b.gap.skillId) ?? 0) - (schedScore.get(a.gap.skillId) ?? 0) ||
          (topoRank.get(a.gap.skillId) ?? 0) - (topoRank.get(b.gap.skillId) ?? 0),
      );
    if (available.length === 0) break;

    const left = capacity - learnHours;
    if (left < MIN_USEFUL_HOURS) break;

    // Prefer the highest-scoring item. If it doesn't fit whole but we can give
    // it most of what it needs, take it partially rather than skipping to a
    // cheaper, less valuable skill — Git was being deferred because it missed
    // the remaining budget by 45 minutes.
    const best = available[0];
    let chosen: Node;
    let take: number;

    const budgetFor = (n: Node) => Math.min(n.gap.hours, maxPerSkill, left);

    if (best.gap.hours <= Math.min(left, maxPerSkill)) {
      chosen = best;
      take = best.gap.hours;
    } else if (budgetFor(best) >= Math.max(MIN_USEFUL_HOURS, Math.min(best.gap.hours, maxPerSkill) * 0.55)) {
      chosen = best;
      take = budgetFor(best);
    } else {
      const fits = available.find((n) => n.gap.hours <= Math.min(left, maxPerSkill));
      if (!fits) break;
      chosen = fits;
      take = fits.gap.hours;
    }

    if (take < MIN_USEFUL_HOURS) break;
    const whole = take >= chosen.gap.hours;

    if (!whole) {
      const fraction = take / chosen.gap.hours;
      partials.set(chosen.gap.skillId, {
        hours: Math.round(take),
        toLevel: Math.round(chosen.gap.current + (chosen.gap.target - chosen.gap.current) * fraction),
      });
    }

    scheduled.push(chosen);
    scheduledIds.add(chosen.gap.skillId);
    learnHours += take;
    remainingPool.splice(remainingPool.indexOf(chosen), 1);
  }

  const deferred = remainingPool;

  // Degenerate case: the horizon is too short for even one useful block.
  let overCapacity = false;
  if (scheduled.length === 0 && ordered.length > 0) {
    const top = ordered[0];
    scheduled.push(top);
    scheduledIds.add(top.gap.skillId);
    partials.set(top.gap.skillId, {
      hours: Math.round(Math.max(1, capacity)),
      toLevel: Math.round(
        top.gap.current + (top.gap.target - top.gap.current) * Math.min(1, capacity / top.gap.hours),
      ),
    });
    learnHours = Math.max(1, capacity);
    const i = deferred.indexOf(top);
    if (i >= 0) deferred.splice(i, 1);
    overCapacity = true;
  }

  /** Scheduled hours for a node, honouring any partial allocation. */
  const hoursFor = (n: Node) => partials.get(n.gap.skillId)?.hours ?? n.gap.hours;
  const toLevelFor = (n: Node) => partials.get(n.gap.skillId)?.toLevel ?? n.gap.target;

  deferred.sort((a, b) => b.gap.priority - a.gap.priority);

  const fullHours = ordered.reduce((s, n) => s + n.gap.hours, 0);
  const weeksForEverything = Math.ceil(fullHours / (1 - BUILD_SHARE) / hoursPerWeek);

  // --------------------------------------------------------------- phases
  // Phases track the calendar, not just the skill count — a 12-week horizon
  // reads naturally as ~4 three-week blocks.
  const phaseCount = Math.min(
    PHASE_ARC.length,
    Math.max(2, Math.min(scheduled.length, Math.round(profile.horizonWeeks / 3))),
  );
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
            .map((n) => `${n.gap.name} ${n.gap.current}→${toLevelFor(n)}`)
            .join(", ")}. ${criticals.length > 3 ? `Plus ${criticals.length - 3} more critical gaps. ` : ""}These are the ones a screener filters on.`
        : `Lift ${bucket
            .slice(0, 3)
            .map((n) => `${n.gap.name} ${n.gap.current}→${toLevelFor(n)}`)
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
        toLevel: toLevelFor(n),
        hours: hoursFor(n),
        partial: partials.has(n.gap.skillId),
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
    bucketHours += hoursFor(n);
    if (bucketHours >= perPhase && phases.length < phaseCount - 1) flush();
  }
  flush();

  // Week boundaries, including the build reservation. Clamped to the student's
  // stated horizon so the plan can never promise more weeks than they have.
  let cursor = 1;
  for (const ph of phases) {
    const phaseTotal = ph.hours / (1 - BUILD_SHARE);
    const weeks = Math.max(1, Math.round(phaseTotal / hoursPerWeek));
    ph.startWeek = cursor;
    ph.endWeek = Math.min(profile.horizonWeeks, cursor + weeks - 1);
    cursor = ph.endWeek + 1;
  }
  const totalWeeks = Math.max(1, Math.min(profile.horizonWeeks, cursor - 1));
  for (const ph of phases) {
    ph.startWeek = Math.min(ph.startWeek, totalWeeks);
    ph.endWeek = Math.min(ph.endWeek, totalWeeks);
  }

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

  const totalHours = Math.round(scheduled.reduce((s, n) => s + hoursFor(n), 0) / (1 - BUILD_SHARE));

  // What this horizon actually buys, and what's left after it.
  const horizonOutcome = stageAtHorizon(analysis.coverage, analysis.stages, profile.horizonWeeks);
  const entryStage = analysis.stages.find((s) => s.stage.id === "entry");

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
    stageNow: analysis.stageNow.label,
    horizonStage: horizonOutcome.stage.label,
    horizonUnlocks: horizonOutcome.stage.unlocks,
    horizonLifts: horizonOutcome.isNew,
    entryWeeks: entryStage && entryStage.weeks > 0 ? entryStage.weeks : -1,
    overCapacity,
    weeksForEverything,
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
    horizon: {
      weeks: profile.horizonWeeks,
      stageNow: analysis.stageNow.label,
      stageAtEnd: horizonOutcome.stage.label,
      lifts: horizonOutcome.isNew,
      unlocks: horizonOutcome.stage.unlocks,
      deferred: deferred.map((d) => ({ skillId: d.gap.skillId, name: d.gap.name, hours: d.gap.hours })),
      weeksForEverything,
      overCapacity,
    },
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
  stageNow: string;
  horizonStage: string;
  horizonUnlocks: string;
  horizonLifts: boolean;
  entryWeeks: number;
  overCapacity: boolean;
  weeksForEverything: number;
}): string {
  const name = ctx.profile.name?.split(" ")[0] || "there";
  const first = ctx.phases[0]?.skills.slice(0, 3).map((s) => s.name).join(", ") ?? "the fundamentals";
  const lines: string[] = [];

  lines.push(
    `**${name}, here is the honest version.** You're at the **${ctx.stageNow}** stage for ${ctx.roleTitle} — ${ctx.coverage}% of the hiring bar, with **${ctx.criticalCount} critical gap${ctx.criticalCount === 1 ? "" : "s"}**.`,
  );

  // The headline a student can actually act on: what this horizon buys them.
  if (ctx.horizonLifts) {
    lines.push(
      `**What your ${ctx.profile.horizonWeeks} weeks buy you: ${ctx.horizonStage}.** That's not the finish line, and pretending otherwise would be dishonest — but it's a real threshold. It unlocks ${ctx.horizonUnlocks.toLowerCase()}`,
    );
  } else {
    lines.push(
      `**Your ${ctx.profile.horizonWeeks} weeks won't lift you past ${ctx.stageNow} on their own** — but they close ${ctx.phases.reduce((s, p) => s + p.skills.length, 0)} of the gaps blocking everything after. Raise your weekly hours or extend the horizon to clear the next threshold.`,
    );
  }

  lines.push(
    `At **${ctx.hoursPerWeek} hours a week**, that's **${ctx.totalHours} hours across ${ctx.totalWeeks} weeks**, assuming ${Math.round(BUILD_SHARE * 100)}% of every week goes into building rather than watching — the ratio most self-taught plans get wrong.${ctx.entryWeeks > 0 ? ` Full entry-level readiness is a **${ctx.entryWeeks}-week** project; aim at the next stage, not the finish line.` : ""}`,
  );

  if (ctx.overCapacity) {
    lines.push(
      `⚠️ **Reality check:** ${ctx.profile.horizonWeeks} weeks at ${ctx.hoursPerWeek}h isn't enough for even one of these gaps properly. The plan below shows the single highest-value thing to start. Closing everything would take about ${ctx.weeksForEverything} weeks at this pace.`,
    );
  }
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
  out.push(`# ${roadmap.roleTitle} Roadmap — ${profile.name || "MargDarshak"}`);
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
  out.push("_Generated by MargDarshak — AI-powered career development platform._");
  return out.join("\n");
}
