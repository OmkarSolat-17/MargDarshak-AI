import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile, getProgress } from "@/lib/db";
import { recordSnapshot } from "@/lib/snapshot";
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

    // Snapshot the plan so the student can see exactly what their change did.
    const reason =
      patch.targetRoleId !== undefined
        ? "Changed target role"
        : patch.hoursPerWeek !== undefined
          ? `Weekly hours set to ${profile.hoursPerWeek}h`
          : patch.horizonWeeks !== undefined
            ? `Horizon set to ${profile.horizonWeeks} weeks`
            : "Profile updated";
    const { diff } = recordSnapshot(userId, profile, reason);
    const readiness = computeReadiness(profile, getProgress(userId), profile.targetRoleId ?? undefined);

    return { profile, readiness, diff };
  });
}
