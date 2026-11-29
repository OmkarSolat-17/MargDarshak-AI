import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile, saveProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { recordSnapshot } from "@/lib/snapshot";
import { rankRoles } from "@/lib/ai/match";
import { selectNextPair, summarise, type DiscoveryAnswer } from "@/lib/ai/discover";

export const dynamic = "force-dynamic";

interface Body {
  action: "next" | "finish";
  answers?: DiscoveryAnswer[];
  freeText?: string;
}

/**
 * Stateless, like the assessment: the client sends back what it has answered
 * and gets the next most-discriminating pair.
 */
export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;
  const answers = body.answers ?? [];

  return withSession(req, ({ userId }) => {
    const summary = summarise(answers, body.freeText);

    if (body.action === "finish") {
      let profile = getProfile(userId) ?? emptyProfile(userId);
      const interests = summary.interests.filter((i) => i.weight >= 0.35).map((i) => i.id);

      profile = {
        ...profile,
        interests: interests.length ? interests : summary.interests.slice(0, 3).map((i) => i.id),
        onboarded: true,
        updatedAt: Date.now(),
      };
      saveProfile(profile);
      recordSnapshot(userId, profile, "Completed career discovery");

      // Re-rank with the inferred interests actually applied.
      const matches = rankRoles(profile, 6);
      return { ok: true, done: true, summary, matches, profile };
    }

    const pair = selectNextPair(answers);
    if (!pair || answers.length >= summary.total) {
      return { ok: true, done: true, summary, needsFinish: true };
    }

    return { ok: true, done: false, pair, summary };
  });
}
