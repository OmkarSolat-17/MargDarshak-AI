import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { ROLE_BY_ID } from "@/lib/data/roles";
import { adjacentRoles, matchRole } from "@/lib/ai/match";
import { analyseGap, compareRoles } from "@/lib/ai/gap";
import { generateRoadmap } from "@/lib/ai/planner";
import { PROJECTS } from "@/lib/data/projects";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const roleId = req.nextUrl.searchParams.get("roleId") ?? "";
  const compareWith = req.nextUrl.searchParams.get("compareWith");

  return withSession(req, ({ userId }) => {
    const role = ROLE_BY_ID.get(roleId);
    if (!role) return { error: "Unknown role" };

    const profile = getProfile(userId) ?? emptyProfile(userId);
    const match = matchRole(profile, role);
    const gap = analyseGap(profile, roleId);
    const roadmap = generateRoadmap(profile, roleId);
    const adjacent = adjacentRoles(roleId, 4).map((a) => ({
      ...a,
      title: ROLE_BY_ID.get(a.roleId)?.title ?? a.roleId,
      score: matchRole(profile, ROLE_BY_ID.get(a.roleId)!).score,
    }));

    return {
      role,
      match,
      gap,
      adjacent,
      isTarget: profile.targetRoleId === roleId,
      projects: PROJECTS.filter((p) => p.roles.includes(roleId)).slice(0, 6),
      comparison:
        compareWith && ROLE_BY_ID.has(compareWith)
          ? (() => {
              const c = compareRoles(profile, roleId, compareWith);
              return {
                sharedGapHours: c.sharedGapHours,
                sharedGaps: c.sharedGaps,
                cheaper: c.cheaper,
                deltaHours: c.deltaHours,
                aHours: c.a.totalHours,
                bHours: c.b.totalHours,
                bTitle: ROLE_BY_ID.get(compareWith)?.title,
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
