/**
 * Provider-agnostic LLM adapter.
 *
 * Design rule for this project: **the product must be fully functional with
 * zero API keys.** Every recommendation, score, gap and roadmap is computed by
 * the deterministic engine in this folder. An LLM is a *writer*, never a
 * decider — when a key is present it rewrites narrative text using the
 * engine's output as grounded context, and when it isn't, the engine's own
 * prose is used instead.
 *
 * That means a judge cloning this repo sees the whole product work offline,
 * and a user with a key gets a warmer voice on top of the same numbers.
 *
 * Set exactly one of:
 *   ANTHROPIC_API_KEY   (recommended — default model claude-sonnet-5-5)
 *   OPENAI_API_KEY
 *   GOOGLE_API_KEY / GEMINI_API_KEY
 *   OLLAMA_BASE_URL     (e.g. http://127.0.0.1:11434, fully local)
 */

export type LlmProvider = "anthropic" | "openai" | "google" | "ollama" | "none";

export interface LlmResult {
  text: string;
  provider: LlmProvider;
  model?: string;
  ms: number;
}

export function detectProvider(): { provider: LlmProvider; model: string } {
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: "anthropic", model: process.env.TRAJECTORY_MODEL || "claude-sonnet-5-5" };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: "openai", model: process.env.TRAJECTORY_MODEL || "gpt-4o-mini" };
  }
  if (process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY) {
    return { provider: "google", model: process.env.TRAJECTORY_MODEL || "gemini-2.0-flash" };
  }
  if (process.env.OLLAMA_BASE_URL) {
    return { provider: "ollama", model: process.env.TRAJECTORY_MODEL || "llama3.1" };
  }
  return { provider: "none", model: "" };
}

export function llmAvailable(): boolean {
  return detectProvider().provider !== "none";
}

interface CallOpts {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

async function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`LLM timeout after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([p, timeout]);
  } finally {
    clearTimeout(timer!);
  }
}

/**
 * Returns null on any failure — callers must have a deterministic fallback.
 * This is intentional: a flaky key should degrade the prose, never the product.
 */
export async function callLlm(opts: CallOpts): Promise<LlmResult | null> {
  const { provider, model } = detectProvider();
  if (provider === "none") return null;

  const started = Date.now();
  const maxTokens = opts.maxTokens ?? 900;
  const temperature = opts.temperature ?? 0.4;
  const timeoutMs = opts.timeoutMs ?? 25_000;

  try {
    let text = "";

    if (provider === "anthropic") {
      const res = await withTimeout(
        fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": process.env.ANTHROPIC_API_KEY!,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            temperature,
            system: opts.system,
            messages: [{ role: "user", content: opts.user }],
          }),
        }),
        timeoutMs,
      );
      if (!res.ok) throw new Error(`anthropic ${res.status}: ${await res.text()}`);
      const json = await res.json();
      text = (json.content ?? []).map((c: { text?: string }) => c.text ?? "").join("").trim();
    } else if (provider === "openai") {
      const res = await withTimeout(
        fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model,
            max_tokens: maxTokens,
            temperature,
            messages: [
              { role: "system", content: opts.system },
              { role: "user", content: opts.user },
            ],
          }),
        }),
        timeoutMs,
      );
      if (!res.ok) throw new Error(`openai ${res.status}: ${await res.text()}`);
      const json = await res.json();
      text = json.choices?.[0]?.message?.content?.trim() ?? "";
    } else if (provider === "google") {
      const key = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY;
      const res = await withTimeout(
        fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
          {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: opts.system }] },
              contents: [{ role: "user", parts: [{ text: opts.user }] }],
              generationConfig: { maxOutputTokens: maxTokens, temperature },
            }),
          },
        ),
        timeoutMs,
      );
      if (!res.ok) throw new Error(`google ${res.status}: ${await res.text()}`);
      const json = await res.json();
      text =
        json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim() ?? "";
    } else if (provider === "ollama") {
      const res = await withTimeout(
        fetch(`${process.env.OLLAMA_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            stream: false,
            options: { temperature, num_predict: maxTokens },
            messages: [
              { role: "system", content: opts.system },
              { role: "user", content: opts.user },
            ],
          }),
        }),
        timeoutMs,
      );
      if (!res.ok) throw new Error(`ollama ${res.status}`);
      const json = await res.json();
      text = json.message?.content?.trim() ?? "";
    }

    if (!text) return null;
    return { text, provider, model, ms: Date.now() - started };
  } catch (err) {
    console.warn("[trajectory] LLM call failed, using deterministic fallback:", (err as Error).message);
    return null;
  }
}

export const MENTOR_SYSTEM = `You are Trajectory's career mentor for Indian students and early-career engineers.

Hard rules:
- You are given a GROUNDING block containing the student's verified profile, their skill-gap analysis and their generated roadmap. Every factual claim about THIS student must come from that block.
- Never invent numbers, scores, hours or skill levels. If the grounding doesn't contain it, say what you'd need to know.
- Be direct and specific. No motivational filler, no "it depends", no bullet-point soup.
- Prefer concrete next actions with a time box ("this week", "in the next 3 hours").
- Indian context: campus placements, CTC in LPA, off-campus applications, referrals, service vs product companies.
- Keep replies under 220 words unless asked for a plan or a list.
- Use markdown sparingly: short paragraphs, occasional bold, lists only when the answer really is a list.
- If the student asks you to do something outside career development, briefly redirect.`;
