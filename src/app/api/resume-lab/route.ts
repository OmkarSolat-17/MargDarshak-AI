import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { analyseResume } from "@/lib/ai/resume";
import { rankRoles } from "@/lib/ai/match";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { text, roleId } = (await req.json()) as { text?: string; roleId?: string };

  return withSession(req, async ({ userId }) => {
    let profile = getProfile(userId) ?? emptyProfile(userId);
    const resumeText = (text ?? profile.resumeText ?? "").trim();

    if (resumeText.length < 60) {
      return {
        ok: false,
        error:
          "No resume on file. Paste one here, or import it in Onboarding first — the analysis compares what you wrote against what your assessment proved.",
      };
    }

    // Keep the newest paste so the rest of the product stays in sync.
    if (text && text.trim().length >= 60 && text.trim() !== profile.resumeText) {
      profile = { ...profile, resumeText: text.trim().slice(0, 20_000), updatedAt: Date.now() };
      saveProfile(profile);
    }

    const target = roleId ?? profile.targetRoleId ?? rankRoles(profile, 1)[0]?.roleId;
    if (!target) return { ok: false, error: "Pick a target role first — the screen simulation is role-specific." };

    const report = await analyseResume(profile, resumeText, target);
    if (!report) return { ok: false, error: "Couldn't analyse that resume." };

    return { ok: true, report };
  });
}
