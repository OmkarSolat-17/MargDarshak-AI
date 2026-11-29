import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile, saveAssessment, getProgress, saveProgress } from "@/lib/db";
import { applyAssessment, emptyProfile } from "@/lib/profile";
import { abilitiesFrom, selectNext, type AdaptiveState } from "@/lib/ai/irt";
import { computeReadiness } from "@/lib/ai/readiness";
import { resolveRole } from "@/lib/roleRegistry";
import { TESTABLE_SKILLS, QUESTIONS_BY_SKILL } from "@/lib/data/questions";
import { SKILL_BY_ID } from "@/lib/data/skills";
import { rankRoles } from "@/lib/ai/match";
import type { AssessmentAnswer, Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * The adaptive session is stateless on the server: the client sends back the
 * answers so far and gets the next maximum-information item. That keeps the
 * engine honest (no hidden state) and makes the whole thing reload-safe.
 */

interface Body {
  action: "start" | "next" | "submit";
  skillIds?: string[];
  answers?: AssessmentAnswer[];
  asked?: string[];
  budget?: number;
}

/** Choose which skills to test: role-critical first, then the student's strongest claims. */
function pickSkills(profile: Profile, limit = 8): string[] {
  const testable = new Set(TESTABLE_SKILLS);
  const picked: string[] = [];

  const target = profile.targetRoleId ? resolveRole(profile, profile.targetRoleId) : undefined;
  const candidateRole = target ?? resolveRole(profile, rankRoles(profile, 1)[0]?.roleId ?? "");

  if (candidateRole) {
    for (const req of [...candidateRole.skills].sort((a, b) => b.weight - a.weight)) {
      if (picked.length >= limit) break;
      if (testable.has(req.skillId) && !picked.includes(req.skillId)) picked.push(req.skillId);
    }
  }

  // Fill with whatever the student has claimed but we haven't verified.
  const claimed = Object.values(profile.skills)
    .filter((s) => !s.verified && testable.has(s.skillId))
    .sort((a, b) => b.level - a.level);
  for (const s of claimed) {
    if (picked.length >= limit) break;
    if (!picked.includes(s.skillId)) picked.push(s.skillId);
  }

  // Last resort: broadly useful defaults.
  for (const fallback of ["programming-fundamentals", "sql", "python", "javascript", "dsa", "communication"]) {
    if (picked.length >= limit) break;
    if (testable.has(fallback) && !picked.includes(fallback)) picked.push(fallback);
  }

  return picked.slice(0, limit);
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;

  return withSession(req, ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);

    const skillIds = (body.skillIds?.length ? body.skillIds : pickSkills(profile)).filter(
      (s) => (QUESTIONS_BY_SKILL[s]?.length ?? 0) > 0,
    );

    const priors: Record<string, number> = {};
    for (const s of skillIds) {
      const state = profile.skills[s];
      if (state && !state.verified) priors[s] = state.level;
    }

    const answers = body.answers ?? [];
    const asked = body.asked ?? answers.map((a) => a.questionId);
    const budget = Math.max(6, Math.min(30, body.budget ?? Math.min(18, skillIds.length * 3)));

    const state: AdaptiveState = { skillIds, asked, answers, budget, priors };

    if (body.action === "submit") {
      const abilities = abilitiesFrom(state);
      const next = applyAssessment(profile, abilities);
      saveProfile(next);

      const result = {
        id: randomUUID(),
        startedAt: answers[0] ? Date.now() - answers.reduce((s, a) => s + a.ms, 0) : Date.now(),
        finishedAt: Date.now(),
        answers,
        abilities,
      };
      saveAssessment(userId, result);

      const progress = getProgress(userId);
      const readiness = computeReadiness(next, progress, next.targetRoleId ?? undefined);
      progress.history = [
        ...progress.history,
        { t: Date.now(), readiness: readiness.score, coverage: readiness.components[0]?.score ?? 0 },
      ].slice(-80);
      saveProgress(userId, progress);

      return {
        done: true,
        abilities,
        profile: next,
        readiness,
        summary: skillIds
          .filter((s) => abilities[s]?.items > 0)
          .map((s) => ({
            skillId: s,
            name: SKILL_BY_ID.get(s)?.name ?? s,
            before: priors[s] ?? null,
            after: next.skills[s]?.level ?? 0,
            theta: abilities[s].theta,
            se: abilities[s].se,
            items: abilities[s].items,
          })),
      };
    }

    const next = selectNext(state);
    const abilities = abilitiesFrom(state);

    if (!next) {
      return { done: true, skillIds, abilities, needsSubmit: true };
    }

    return {
      done: false,
      skillIds,
      item: {
        id: next.question.id,
        skillId: next.skillId,
        skillName: SKILL_BY_ID.get(next.skillId)?.name ?? next.skillId,
        stem: next.question.stem,
        options: next.question.options,
        // Difficulty is shown to the user so the adaptivity is visible, but the
        // answer index never leaves the server until they've responded.
        difficulty: next.question.b,
      },
      diagnostics: {
        info: next.info,
        theta: next.theta,
        se: next.se,
        index: next.index,
        total: next.total,
      },
      abilities,
    };
  });
}
