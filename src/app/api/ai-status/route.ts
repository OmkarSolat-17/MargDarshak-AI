import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { activeModel, callLlm, detectProvider, lastLlmError, llmAvailable } from "@/lib/ai/llm";
import { storageBackend } from "@/lib/db";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Live status of the generative layer, plus an optional round-trip probe. */
export async function GET(req: NextRequest) {
  const probe = req.nextUrl.searchParams.get("probe") === "1";

  return withSession(req, async () => {
    const { provider } = detectProvider();
    const model = llmAvailable() ? await activeModel() : "";

    let ping: { ok: boolean; ms: number; reply: string } | null = null;
    if (probe && llmAvailable()) {
      const started = Date.now();
      const r = await callLlm({
        system: "You are a connectivity probe. Reply with exactly: OK",
        user: "Reply with exactly: OK",
        maxTokens: 300,
        temperature: 0,
        timeoutMs: 20_000,
      });
      ping = { ok: Boolean(r), ms: Date.now() - started, reply: r?.text.slice(0, 40) ?? "" };
    }

    return {
      configured: llmAvailable(),
      provider: llmAvailable() ? provider : "none",
      model,
      lastError: lastLlmError(),
      storage: storageBackend(),
      ping,
    };
  });
}
