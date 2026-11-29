import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { synthesizeRole } from "@/lib/ai/synthesize";
import { matchRole } from "@/lib/ai/match";
import { analyseGap } from "@/lib/ai/gap";
import { llmAvailable } from "@/lib/ai/llm";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Generate a role that isn't in our taxonomy, attach it to this student's
 * profile, and immediately run the full deterministic engine against it.
 */
export async function POST(req: NextRequest) {
  const { query } = (await req.json()) as { query?: string };
  const q = (query ?? "").trim();

  if (q.length < 3) {
    return withSession(req, () => ({ ok: false, error: "Describe the career in a few words." }));
  }

  const role = await synthesizeRole(q);

  return withSession(req, ({ userId }) => {
    if (!role) {
      return {
        ok: false,
        error: "Couldn't build a profile for that. Try naming the work more concretely — e.g. 'machine learning for climate modelling'.",
      };
    }

    let profile = getProfile(userId) ?? emptyProfile(userId);
    const existing = (profile.customRoles ?? []).filter((r) => r.id !== role.id);
    profile = {
      ...profile,
      // Keep the five most recent custom roles so the career map stays readable.
      customRoles: [role, ...existing].slice(0, 5),
      updatedAt: Date.now(),
    };
    saveProfile(profile);

    const match = matchRole(profile, role);
    const gap = analyseGap(profile, role.id);

    return {
      ok: true,
      role,
      match,
      gap: {
        coverage: gap.coverage,
        criticalCount: gap.criticalCount,
        totalHours: gap.totalHours,
        topGaps: gap.gaps.slice(0, 6),
        existing: gap.existing.slice(0, 6),
        stageNow: gap.stageNow,
      },
      generatedBy: role.source === "llm" ? "llm" : "vector-blend",
      llmConfigured: llmAvailable(),
    };
  });
}

/** Remove a synthesised role. */
export async function DELETE(req: NextRequest) {
  const roleId = req.nextUrl.searchParams.get("roleId") ?? "";
  return withSession(req, ({ userId }) => {
    let profile = getProfile(userId) ?? emptyProfile(userId);
    profile = {
      ...profile,
      customRoles: (profile.customRoles ?? []).filter((r) => r.id !== roleId),
      targetRoleId: profile.targetRoleId === roleId ? null : profile.targetRoleId,
    };
    saveProfile(profile);
    return { ok: true, profile };
  });
}
