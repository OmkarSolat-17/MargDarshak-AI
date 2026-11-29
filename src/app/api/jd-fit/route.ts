import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { analyseJd } from "@/lib/ai/jdfit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const { text } = (await req.json()) as { text?: string };
  const jd = (text ?? "").trim();

  return withSession(req, ({ userId }) => {
    if (jd.length < 80) {
      return { ok: false, error: "Paste the full job description — at least a few lines of requirements." };
    }
    const profile = getProfile(userId) ?? emptyProfile(userId);
    return { ok: true, report: analyseJd(jd, profile), chars: jd.length };
  });
}
