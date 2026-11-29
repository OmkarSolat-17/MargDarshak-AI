import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, getProgress, saveProgress } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { computeReadiness } from "@/lib/ai/readiness";
import { recordSnapshot } from "@/lib/snapshot";
import { PROJECT_BY_ID } from "@/lib/data/projects";
import { applyEvidence } from "@/lib/profile";
import { saveProfile } from "@/lib/db";

export const dynamic = "force-dynamic";

interface Body {
  taskId?: string;
  projectId?: string;
  done: boolean;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;

  return withSession(req, ({ userId }) => {
    let profile = getProfile(userId) ?? emptyProfile(userId);
    const progress = getProgress(userId);

    if (body.taskId) {
      const set = new Set(progress.completedTasks);
      if (body.done) set.add(body.taskId);
      else set.delete(body.taskId);
      progress.completedTasks = Array.from(set);
    }

    if (body.projectId) {
      const set = new Set(progress.completedProjects);
      if (body.done) set.add(body.projectId);
      else set.delete(body.projectId);
      progress.completedProjects = Array.from(set);

      // Shipping a project is real evidence — it moves the skills it exercised.
      const project = PROJECT_BY_ID.get(body.projectId);
      if (project && body.done) {
        profile = applyEvidence(
          profile,
          project.skills.map((skillId) => {
            const current = profile.skills[skillId]?.level ?? 0;
            return {
              skillId,
              level: Math.min(88, Math.max(current + 12, 58)),
              confidence: 0.6,
              source: "project" as const,
              snippet: `Shipped: ${project.title}`,
            };
          }),
        );
        saveProfile(profile);
      }
    }

    const reason = body.projectId
      ? `${body.done ? "Shipped" : "Un-shipped"} ${PROJECT_BY_ID.get(body.projectId)?.title ?? "a project"}`
      : `Task ${body.done ? "completed" : "reopened"}`;
    saveProgress(userId, progress);
    const { progress: next, diff } = recordSnapshot(userId, profile, reason, progress);
    const readiness = computeReadiness(profile, next, profile.targetRoleId ?? undefined);
    return { progress: next, readiness, profile, diff };
  });
}
