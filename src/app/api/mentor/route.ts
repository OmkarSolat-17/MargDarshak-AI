import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { appendChat, clearChat, getChat, getProfile, getProgress } from "@/lib/db";
import { emptyProfile } from "@/lib/profile";
import { askMentor, buildGrounding } from "@/lib/ai/mentor";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: NextRequest) {
  return withSession(req, ({ userId }) => {
    const profile = getProfile(userId) ?? emptyProfile(userId);
    const progress = getProgress(userId);
    return {
      messages: getChat(userId),
      grounding: buildGrounding({ profile, progress }).text,
    };
  });
}

export async function POST(req: NextRequest) {
  const { question } = (await req.json()) as { question?: string };
  const q = (question ?? "").trim().slice(0, 1200);

  const session = await withSession(req, async ({ userId }) => {
    if (!q) return { error: "Ask me something." };

    const profile = getProfile(userId) ?? emptyProfile(userId);
    const progress = getProgress(userId);
    const history = getChat(userId, 20).map((m) => ({ role: m.role, content: m.content }));

    appendChat(userId, "user", q);
    const reply = await askMentor(q, { profile, progress }, history);
    appendChat(userId, "assistant", reply.text, {
      mode: reply.mode,
      intent: reply.intent,
      provider: reply.provider,
      citations: reply.citations,
      latencyMs: reply.latencyMs,
    });

    return { reply };
  });

  return session;
}

export async function DELETE(req: NextRequest) {
  return withSession(req, ({ userId }) => {
    clearChat(userId);
    return { ok: true };
  });
}
