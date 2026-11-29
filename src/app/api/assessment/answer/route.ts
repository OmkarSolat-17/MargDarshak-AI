import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { getQuestion } from "@/lib/data/questions";
import { pCorrect } from "@/lib/ai/irt";

export const dynamic = "force-dynamic";

/**
 * Grading happens server-side so the answer key never ships to the browser.
 * We also return the model's pre-answer probability of success, which is what
 * makes the "the engine expected you to get this right" feedback possible.
 */
export async function POST(req: NextRequest) {
  const { questionId, chosen, theta } = (await req.json()) as {
    questionId: string;
    chosen: number;
    theta?: number;
  };

  return withSession(req, () => {
    const q = getQuestion(questionId);
    if (!q) return { error: "Unknown question" };

    const correct = chosen === q.answer;
    const expected = theta === undefined ? null : Number(pCorrect(theta, q).toFixed(3));

    return {
      correct,
      answer: q.answer,
      why: q.why,
      difficulty: q.b,
      expected,
      surprise:
        expected === null
          ? null
          : correct && expected < 0.4
            ? "above-estimate"
            : !correct && expected > 0.72
              ? "below-estimate"
              : "as-expected",
    };
  });
}
