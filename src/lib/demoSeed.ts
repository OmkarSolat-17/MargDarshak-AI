/**
 * Demo seeding, extracted so it can run from two places.
 *
 * On serverless hosts each instance owns its own /tmp, so a session written by
 * one instance is invisible to the next. Verified live: /api/state returned
 * the full demo profile while /api/resume-lab, seconds later, reported no
 * resume on file. The seed-marker cookie lets any instance notice that this
 * visitor had the demo loaded, and rebuild it before answering.
 */

import { randomUUID } from "node:crypto";
import { clearChat, getProgress, saveAssessment, saveProfile, saveProgress } from "./db";
import { applyEvidence, applyAssessment, applySelfReport, emptyProfile } from "./profile";
import { extractSkills } from "./ai/extract";
import { abilitiesFrom, pCorrect, type AdaptiveState } from "./ai/irt";
import { QUESTIONS_BY_SKILL } from "./data/questions";
import { computeReadiness } from "./ai/readiness";
import { recordSnapshot } from "./snapshot";
import { rankRoles } from "./ai/match";
import { DEMO_LATENT_THETA, DEMO_PROFILE, DEMO_RESUME } from "./data/demo";
import type { AssessmentAnswer } from "./types";

/** Deterministic PRNG so the demo looks identical in every recording. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function seedDemo(userId: string) {

    clearChat(userId);

    // 1. Fresh profile with the demo student's stated context.
    let profile = emptyProfile(userId);
    profile = {
      ...profile,
      name: DEMO_PROFILE.name,
      email: DEMO_PROFILE.email,
      education: DEMO_PROFILE.education,
      hoursPerWeek: DEMO_PROFILE.hoursPerWeek,
      horizonWeeks: DEMO_PROFILE.horizonWeeks,
      interests: DEMO_PROFILE.interests,
      resumeText: DEMO_RESUME,
      githubUsername: "ananyak-dev",
      onboarded: true,
    };

    // 2. Run the real extraction pipeline over the demo resume.
    const extraction = extractSkills(DEMO_RESUME, { semantic: true });
    profile = applyEvidence(
      profile,
      extraction.evidence.map((e) => ({
        skillId: e.skillId,
        level: e.level,
        confidence: e.confidence,
        source: "resume" as const,
        snippet: e.snippet,
      })),
    );

    // A couple of honest self-reports the resume can't express.
    profile = applySelfReport(profile, {
      communication: 62,
      "problem-solving": 58,
      "time-management": 50,
      interviewing: 30,
      "system-design": 18,
      "llm-engineering": 12,
    });

    // 3. Simulate the adaptive assessment against the real IRT engine.
    const rand = mulberry32(20261129);
    const skillIds = Object.keys(DEMO_LATENT_THETA).filter(
      (s) => (QUESTIONS_BY_SKILL[s]?.length ?? 0) > 0,
    );
    const answers: AssessmentAnswer[] = [];
    for (const skillId of skillIds) {
      const trueTheta = DEMO_LATENT_THETA[skillId];
      const pool = [...(QUESTIONS_BY_SKILL[skillId] ?? [])]
        // Pick items near the student's true ability, as the adaptive selector would.
        .sort((a, b) => Math.abs(a.b - trueTheta) - Math.abs(b.b - trueTheta))
        .slice(0, 3);
      for (const q of pool) {
        const p = pCorrect(trueTheta, q);
        const correct = rand() < p;
        answers.push({
          questionId: q.id,
          skillId,
          chosen: correct ? q.answer : (q.answer + 1) % q.options.length,
          correct,
          ms: 9000 + Math.round(rand() * 22000),
        });
      }
    }

    const state: AdaptiveState = {
      skillIds,
      asked: answers.map((a) => a.questionId),
      answers,
      budget: answers.length,
      priors: Object.fromEntries(
        skillIds.map((s) => [s, profile.skills[s]?.level ?? 50]).filter(([, v]) => v !== undefined),
      ) as Record<string, number>,
    };
    const abilities = abilitiesFrom(state);
    profile = applyAssessment(profile, abilities);

    // 4. Target the role the engine itself ranks first.
    const top = rankRoles(profile, 1)[0];
    profile = { ...profile, targetRoleId: top?.roleId ?? "ai-engineer" };
    saveProfile(profile);

    saveAssessment(userId, {
      id: randomUUID(),
      startedAt: Date.now() - 14 * 60_000,
      finishedAt: Date.now(),
      answers,
      abilities,
    });

    // 5. A little history so the progress chart isn't empty.
    const progress = getProgress(userId);
    const readiness = computeReadiness(profile, progress, profile.targetRoleId ?? undefined);
    const base = readiness.score;
    const now = Date.now();
    progress.history = [
      { t: now - 28 * 86400000, readiness: Math.max(4, base - 19), coverage: Math.max(4, base - 24) },
      { t: now - 21 * 86400000, readiness: Math.max(5, base - 14), coverage: Math.max(6, base - 18) },
      { t: now - 14 * 86400000, readiness: Math.max(6, base - 9), coverage: Math.max(8, base - 12) },
      { t: now - 7 * 86400000, readiness: Math.max(7, base - 4), coverage: Math.max(9, base - 6) },
      { t: now, readiness: base, coverage: readiness.components[0]?.score ?? 0 },
    ];
    progress.completedTasks = [];
    progress.completedProjects = [];
    saveProgress(userId, progress);

    // Baseline snapshot so the student's very first change produces a diff.
    recordSnapshot(userId, profile, "Loaded demo student", progress);

    return {
      ok: true,
      profile,
      readiness,
      extraction: {
        sentences: extraction.sentences,
        lexicalHits: extraction.lexicalHits,
        semanticHits: extraction.semanticHits,
        found: extraction.evidence.length,
      },
      assessment: { items: answers.length, skills: skillIds.length },
    };

}
