import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { resolveRole } from "@/lib/roleRegistry";
import { adjacentRoles, matchRole, matchRoleInContext } from "@/lib/ai/match";
import { analyseGap, compareRoles } from "@/lib/ai/gap";
import { generateRoadmap } from "@/lib/ai/planner";
import { PROJECTS } from "@/lib/data/projects";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const roleId = req.nextUrl.searchParams.get("roleId") ?? "";
  const compareWith = req.nextUrl.searchParams.get("compareWith");

  return withSession(req, ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);
    const role = resolveRole(profile, roleId);
    if (!role) return { error: "Unknown role" };

    // Use the cohort-aware variant so the quadrant matches the career map.
    const match = matchRoleInContext(profile, roleId) ?? matchRole(profile, role);
    const gap = analyseGap(profile, roleId);
    const roadmap = generateRoadmap(profile, roleId);
    const adjacent = adjacentRoles(roleId, 4).map((a) => ({
      ...a,
      title: resolveRole(profile, a.roleId)?.title ?? a.roleId,
      score: matchRole(profile, resolveRole(profile, a.roleId)!).score,
    }));

    return {
      role,
      match,
      gap,
      adjacent,
      isTarget: profile.targetRoleId === roleId,
      projects: PROJECTS.filter((p) => p.roles.includes(roleId)).slice(0, 6),
      comparison:
        compareWith && resolveRole(profile, compareWith)
          ? (() => {
              const c = compareRoles(profile, roleId, compareWith);
              return {
                sharedGapHours: c.sharedGapHours,
                sharedGaps: c.sharedGaps,
                cheaper: c.cheaper,
                deltaHours: c.deltaHours,
                aHours: c.a.totalHours,
                bHours: c.b.totalHours,
                bTitle: resolveRole(profile, compareWith)?.title,
              };
            })()
          : null,
      planSummary: {
        weeks: roadmap.totalWeeks,
        hours: roadmap.totalHours,
        phases: roadmap.phases.length,
        projects: roadmap.projects.length,
      },
    };
  });
}
