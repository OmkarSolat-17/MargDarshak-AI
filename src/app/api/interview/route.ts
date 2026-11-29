import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getProfile } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { generateQuestions, gradeAnswer, type InterviewQuestion } from "@/lib/ai/interview";
import { rankRoles } from "@/lib/ai/match";
import { resolveRole } from "@/lib/roleRegistry";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface Body {
  action: "start" | "grade";
  roleId?: string;
  count?: number;
  question?: InterviewQuestion;
  answer?: string;
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as Body;

  return withSession(req, async ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);
    const roleId = body.roleId ?? profile.targetRoleId ?? rankRoles(profile, 1)[0]?.roleId ?? "";
    const role = resolveRole(profile, roleId);

    if (!role) {
      return { ok: false, error: "Pick a target role first — the questions are generated from it." };
    }

    if (body.action === "grade") {
      if (!body.question || !body.answer?.trim()) {
        return { ok: false, error: "Write an answer first." };
      }
      const grade = await gradeAnswer(profile, roleId, body.question, body.answer);
      return { ok: true, grade };
    }

    const { questions, source } = await generateQuestions(profile, roleId, Math.min(8, body.count ?? 6));
    return { ok: true, roleId, roleTitle: role.title, questions, source };
  });
}
