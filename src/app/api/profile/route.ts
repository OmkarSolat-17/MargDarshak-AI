import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile, saveProgress, getProgress } from "@/lib/db";
import { applySelfReport, emptyProfile } from "@/lib/profile";
import { computeReadiness } from "@/lib/ai/readiness";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

interface Patch {
  name?: string;
  email?: string;
  education?: Partial<Profile["education"]>;
  hoursPerWeek?: number;
  horizonWeeks?: number;
  interests?: string[];
  targetRoleId?: string | null;
  selfReport?: Record<string, number>;
  onboarded?: boolean;
}

export async function POST(req: NextRequest) {
  const patch = (await req.json()) as Patch;

  return withSession(req, ({ userId }) => {
    let profile = getProfile(userId) ?? emptyProfile(userId);

    profile = {
      ...profile,
      name: patch.name ?? profile.name,
      email: patch.email ?? profile.email,
      education: { ...profile.education, ...(patch.education ?? {}) },
      hoursPerWeek:
        patch.hoursPerWeek !== undefined
          ? Math.max(2, Math.min(60, Math.round(patch.hoursPerWeek)))
          : profile.hoursPerWeek,
      horizonWeeks:
        patch.horizonWeeks !== undefined
          ? Math.max(4, Math.min(52, Math.round(patch.horizonWeeks)))
          : profile.horizonWeeks,
      interests: patch.interests ?? profile.interests,
      targetRoleId: patch.targetRoleId !== undefined ? patch.targetRoleId : profile.targetRoleId,
      onboarded: patch.onboarded ?? profile.onboarded,
      updatedAt: Date.now(),
    };

    if (patch.selfReport && Object.keys(patch.selfReport).length) {
      profile = applySelfReport(profile, patch.selfReport);
    }

    saveProfile(profile);

    // Snapshot readiness so the progress chart has a real time series.
    const progress = getProgress(userId);
    const readiness = computeReadiness(profile, progress, profile.targetRoleId ?? undefined);
    const last = progress.history[progress.history.length - 1];
    if (!last || Math.abs(last.readiness - readiness.score) >= 1 || Date.now() - last.t > 60_000) {
      progress.history = [
        ...progress.history,
        { t: Date.now(), readiness: readiness.score, coverage: readiness.components[0]?.score ?? 0 },
      ].slice(-80);
      saveProgress(userId, progress);
    }

    return { profile, readiness };
  });
}
