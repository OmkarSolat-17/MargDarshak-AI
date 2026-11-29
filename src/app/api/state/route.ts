import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, getProgress } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { rankRoles, adjacentRoles } from "@/lib/ai/match";
import { analyseGap } from "@/lib/ai/gap";
import { computeReadiness, projectReadiness } from "@/lib/ai/readiness";
import { generateRoadmap } from "@/lib/ai/planner";
import { llmAvailable, detectProvider } from "@/lib/ai/llm";
import { TESTABLE_SKILLS } from "@/lib/data/questions";
import { latestDiff } from "@/lib/snapshot";

export const dynamic = "force-dynamic";

/**
 * One call returns everything the dashboard needs. Keeps the client simple and
 * means the whole app state is inspectable in a single network response.
 */
export async function GET(req: NextRequest) {
  return withSession(req, ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);
    const progress = getProgress(userId);
    // No hard limit: a synthesised role must not silently push a built-in
    // one out of the career map.
    const matches = rankRoles(profile);
    const targetRoleId = profile.targetRoleId ?? (profile.onboarded ? matches[0]?.roleId ?? null : null);
    const readiness = computeReadiness(profile, progress, targetRoleId ?? undefined);
    const gap = targetRoleId ? analyseGap(profile, targetRoleId) : null;
    const roadmap = targetRoleId ? generateRoadmap(profile, targetRoleId) : null;

    return {
      profile,
      progress,
      readiness,
      matches,
      targetRoleId,
      gap,
      roadmap,
      adjacent: targetRoleId ? adjacentRoles(targetRoleId, 4) : [],
      diff: latestDiff(progress),
      projection: roadmap
        ? projectReadiness(readiness.score, Math.min(roadmap.totalWeeks, 26))
        : [],
      engine: {
        llm: llmAvailable(),
        provider: llmAvailable() ? detectProvider().provider : "deterministic",
        testableSkills: TESTABLE_SKILLS.length,
      },
    };
  });
}
