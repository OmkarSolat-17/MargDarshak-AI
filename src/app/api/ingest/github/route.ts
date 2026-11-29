import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile } from "@/lib/db";
import { applyEvidence, emptyProfile } from "@/lib/profile";
import { analyseGithub } from "@/lib/ai/github";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: NextRequest) {
  const { username } = (await req.json()) as { username?: string };
  const report = await analyseGithub(username ?? "");

  return withSession(req, ({ userId }) => {
    if (!report.ok) return { ok: false, error: report.error, report };

    let profile = getProfile(userId) ?? emptyProfile(userId);
    profile = applyEvidence(
      profile,
      report.evidence.map((e) => ({
        skillId: e.skillId,
        level: e.level,
        confidence: e.confidence,
        source: "github" as const,
        snippet: e.snippet,
      })),
    );
    profile = { ...profile, githubUsername: report.username };
    saveProfile(profile);

    return { ok: true, report, profile };
  });
}
