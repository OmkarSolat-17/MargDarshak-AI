/**
 * Career Readiness Score.
 *
 * One number a student can watch move, decomposed into five things they can
 * actually act on. Deliberately harsh on unverified self-report and on
 * "I know things but have shipped nothing", because that is exactly the
 * failure mode that leaves good students unplaced.
 */

import { ROLE_BY_ID } from "../data/roles";
import { analyseGap } from "./gap";
import type { Profile, ProgressState, ReadinessBreakdown } from "../types";

const INTERVIEW_SKILLS = ["dsa", "system-design", "communication", "interviewing", "problem-solving"];
const PROOF_SKILLS = ["git", "portfolio-building", "technical-writing"];

function band(score: number): ReadinessBreakdown["band"] {
  if (score >= 82) return "Offer-Ready";
  if (score >= 66) return "Interview-Ready";
  if (score >= 45) return "Building";
  if (score >= 25) return "Foundation";
  return "Explorer";
}

export function computeReadiness(
  profile: Profile,
  progress: ProgressState,
  roleId?: string,
): ReadinessBreakdown {
  const targetId = roleId ?? profile.targetRoleId;
  const role = targetId ? ROLE_BY_ID.get(targetId) : undefined;

  // ---- 1. Role coverage (40%)
  const analysis = targetId ? analyseGap(profile, targetId) : null;
  const coverage = analysis?.coverage ?? 0;

  // ---- 2. Verification (15%) — how much of the role vector is quiz-verified
  let verifiedWeight = 0;
  let totalWeight = 0;
  if (role) {
    for (const req of role.skills) {
      totalWeight += req.weight;
      const s = profile.skills[req.skillId];
      if (s?.verified) verifiedWeight += req.weight * Math.min(1, s.confidence / 0.8);
    }
  }
  const verification = totalWeight ? (verifiedWeight / totalWeight) * 100 : 0;

  // ---- 3. Proof of work (20%)
  const shipped = progress.completedProjects.length;
  const proofSkill =
    PROOF_SKILLS.reduce((s, id) => s + (profile.skills[id]?.level ?? 0), 0) / PROOF_SKILLS.length;
  const proof = Math.min(100, shipped * 26 + proofSkill * 0.4);

  // ---- 4. Interview readiness (15%)
  const interview =
    INTERVIEW_SKILLS.reduce((s, id) => s + (profile.skills[id]?.level ?? 0), 0) / INTERVIEW_SKILLS.length;

  // ---- 5. Momentum (10%)
  const done = progress.completedTasks.length;
  const recent = progress.history.slice(-6);
  const trend = recent.length >= 2 ? recent[recent.length - 1].readiness - recent[0].readiness : 0;
  const momentum = Math.min(100, done * 4.5 + Math.max(0, trend) * 2.5);

  const components = [
    {
      key: "coverage",
      label: "Role skill coverage",
      score: Math.round(coverage),
      weight: 0.4,
      detail: role
        ? `${Math.round(coverage)}% of the ${role.title} requirement vector, weighted by importance.`
        : "Pick a target role to unlock this.",
    },
    {
      key: "verification",
      label: "Verified, not claimed",
      score: Math.round(verification),
      weight: 0.15,
      detail:
        verification < 30
          ? "Most of your profile is self-reported. Take the adaptive assessment — unverified skills are discounted here and by recruiters."
          : `${Math.round(verification)}% of your role-critical skills are backed by assessment evidence.`,
    },
    {
      key: "proof",
      label: "Proof of work",
      score: Math.round(proof),
      weight: 0.2,
      detail:
        shipped === 0
          ? "No completed portfolio projects yet. This is the fastest-moving component on this list."
          : `${shipped} project${shipped === 1 ? "" : "s"} shipped and documented.`,
    },
    {
      key: "interview",
      label: "Interview readiness",
      score: Math.round(interview),
      weight: 0.15,
      detail: "DSA, system design, communication and structured answering — the actual filter in Indian hiring.",
    },
    {
      key: "momentum",
      label: "Momentum",
      score: Math.round(momentum),
      weight: 0.1,
      detail:
        done === 0
          ? "No roadmap tasks completed yet. Consistency beats intensity."
          : `${done} roadmap task${done === 1 ? "" : "s"} completed${trend > 0 ? `, readiness up ${trend.toFixed(1)} pts` : ""}.`,
    },
  ];

  const score = Math.round(components.reduce((s, c) => s + c.score * c.weight, 0));

  // Next best action = weakest component by weighted headroom.
  const weakest = [...components].sort(
    (a, b) => (100 - b.score) * b.weight - (100 - a.score) * a.weight,
  )[0];

  const actions: Record<string, string> = {
    coverage: analysis?.gaps[0]
      ? `Start on ${analysis.gaps[0].name} — it's the highest return-on-hours gap in your plan right now.`
      : "Pick a target role so the plan has something to aim at.",
    verification: "Run the 12-minute adaptive assessment. It replaces guesses with evidence and usually moves this score the most.",
    proof: "Ship the first project in your roadmap, deploy it, and write the README. One finished thing beats three abandoned ones.",
    interview: "Add a weekly DSA block and record one mock interview. Both are measurable within a fortnight.",
    momentum: "Complete this week's plan. Three consecutive weeks is what makes the rest of this compound.",
  };

  return {
    score,
    band: band(score),
    components,
    nextBestAction: actions[weakest.key] ?? actions.coverage,
  };
}

/** A projection of where readiness lands if the plan is followed. */
export function projectReadiness(
  current: number,
  weeks: number,
  adherence = 0.75,
): { week: number; projected: number }[] {
  const out: { week: number; projected: number }[] = [];
  const ceiling = 92;
  let value = current;
  for (let w = 0; w <= weeks; w++) {
    out.push({ week: w, projected: Number(value.toFixed(1)) });
    // Diminishing returns as you approach the ceiling.
    value += ((ceiling - value) / Math.max(4, weeks - w + 3)) * adherence * 1.35;
    value = Math.min(ceiling, value);
  }
  return out;
}
