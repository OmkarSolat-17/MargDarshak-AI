/**
 * Provider-agnostic LLM adapter.
 *
 * MargDarshak is a **hybrid intelligence** system. The deterministic engine in
 * this folder computes every score, match, gap and plan — those are maths, and
 * maths should be auditable, reproducible and explainable. The generative
 * layer handles the things maths genuinely cannot:
 *
 *   · synthesising a brand-new role profile for a career outside our taxonomy
 *   · conducting and grading an open-ended mock interview
 *   · turning grounded numbers into advice in a student's own context
 *
 * Both layers are real. Neither is decoration. And because the deterministic
 * layer can always answer on its own, a missing key degrades the *prose*, not
 * the product.
 *
 * Supported providers (set exactly one):
 *   GOOGLE_API_KEY / GEMINI_API_KEY   — free tier at aistudio.google.com
 *   ANTHROPIC_API_KEY
 *   OPENAI_API_KEY
 *   OLLAMA_BASE_URL                   — fully local
 */

export type LlmProvider = "google" | "anthropic" | "openai" | "ollama" | "none";

export interface LlmResult {
  text: string;
  provider: LlmProvider;
  model: string;
  ms: number;
}

export function detectProvider(): { provider: LlmProvider; model: string } {
  const override = process.env.MARGDARSHAK_MODEL;
  if (process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY) {
    return { provider: "google", model: override || "" };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: "anthropic", model: override || "claude-sonnet-5-5" };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: "openai", model: override || "gpt-4o-mini" };
  }
  if (process.env.OLLAMA_BASE_URL) {
    return { provider: "ollama", model: override || "llama3.1" };
  }
  return { provider: "none", model: "" };
}

export function llmAvailable(): boolean {
  return detectProvider().provider !== "none";
}

// ───────────────────────────────────────────────────────── model discovery
/**
 * Gemini model IDs churn faster than any hardcoded default survives. Rather
 * than guessing and 404-ing on someone else's key, ask the API what it can
 * actually serve and pick the best match. Cached for the process lifetime.
 */
let cachedGoogleModel: string | null = null;

/**
 * Ordered by what actually behaves well in practice, benchmarked against a
 * live key rather than guessed:
 *   · gemini-3.5-flash          ~1s, honours responseMimeType=application/json
 *   · gemini-3-flash-preview    ~1s, same
 *   · the "-latest" aliases     resolve to heavy reasoning models that spend
 *                               the whole token budget thinking and time out
 *   · gemini-2.x                404s for keys created after the deprecation
 * So the aliases sit at the bottom, not the top.
 */
const GOOGLE_PREFERENCE = [
  /^gemini-3\.5-flash$/,
  /^gemini-3-flash-preview$/,
  /^gemini-3\.5-flash-lite$/,
  /^gemini-3\.\d+-flash$/,
  /^gemini-3-flash/,
  /flash-latest$/,
  /flash$/,
  /pro-latest$/,
];

let cachedModelList: string[] | null = null;

async function listGoogleModels(key: string): Promise<string[]> {
  if (cachedModelList) return cachedModelList;
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${key}`, {
      signal: AbortSignal.timeout(10_000),
    });
    if (res.ok) {
      const json = (await res.json()) as {
        models?: { name: string; supportedGenerationMethods?: string[] }[];
      };
      cachedModelList = (json.models ?? [])
        .filter((m) => (m.supportedGenerationMethods ?? []).includes("generateContent"))
        .map((m) => m.name.replace(/^models\//, ""))
        // Exclude specialised endpoints that won't behave like a chat model.
        .filter((n) => !/embedding|aqa|imagen|veo|tts|image|vision-only/i.test(n));
      return cachedModelList;
    }
  } catch (err) {
    console.warn("[margdarshak] model discovery failed:", (err as Error).message);
  }
  return [];
}

/**
 * Known-good default. Discovery costs a full round trip, and on serverless
 * every cold instance pays it again — enough to push role synthesis past its
 * timeout on the live deployment. So we assume this model and only discover
 * if a call actually fails, which is the rare case rather than the default.
 */
const GOOGLE_DEFAULT = "gemini-3.5-flash";

async function resolveGoogleModel(key: string): Promise<string> {
  if (cachedGoogleModel) return cachedGoogleModel;
  if (process.env.MARGDARSHAK_MODEL) {
    cachedGoogleModel = process.env.MARGDARSHAK_MODEL;
    return cachedGoogleModel;
  }
  if (!process.env.MARGDARSHAK_DISCOVER_MODEL) {
    cachedGoogleModel = GOOGLE_DEFAULT;
    return cachedGoogleModel;
  }
  const usable = await listGoogleModels(key);
  for (const pattern of GOOGLE_PREFERENCE) {
    const hit = usable.find((n) => pattern.test(n));
    if (hit) {
      cachedGoogleModel = hit;
      console.log(`[margdarshak] Gemini model resolved: ${hit}`);
      return hit;
    }
  }
  cachedGoogleModel = usable[0] ?? "gemini-3.5-flash";
  return cachedGoogleModel;
}

/** Status codes worth retrying rather than surrendering to. */
const TRANSIENT = new Set([429, 500, 502, 503, 504]);

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Next-best model for this key, excluding one that's currently struggling. */
async function nextGoogleModel(key: string, exclude: string): Promise<string | null> {
  const usable = await listGoogleModels(key);
  for (const pattern of GOOGLE_PREFERENCE) {
    const hit = usable.find((n) => pattern.test(n) && n !== exclude);
    if (hit) return hit;
  }
  return null;
}

/** Resolves the concrete model id that will be used, for the /ai page. */
export async function activeModel(): Promise<string> {
  const { provider, model } = detectProvider();
  if (provider === "google") {
    return resolveGoogleModel(process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "");
  }
  return model;
}

// ──────────────────────────────────────────────────────────────── calling

interface CallOpts {
  system: string;
  user: string;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
  /** Ask the provider for strict JSON where it supports it. */
  json?: boolean;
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

/** Last error, surfaced on the /ai transparency page so failures aren't silent. */
let lastError: string | null = null;
export function lastLlmError(): string | null {
  return lastError;
}

/**
 * Returns null on any failure — every caller has a deterministic fallback.
 * A flaky key should degrade the prose, never break the product.
 */
export async function callLlm(opts: CallOpts): Promise<LlmResult | null> {
  const { provider } = detectProvider();
  if (provider === "none") return null;

  const started = Date.now();
  const maxTokens = opts.maxTokens ?? 900;
  const temperature = opts.temperature ?? 0.4;
  const timeoutMs = opts.timeoutMs ?? 30_000;

  try {
    let text = "";
    let model = detectProvider().model;

    if (provider === "google") {
      const key = process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "";
      model = await resolveGoogleModel(key);

      // Gemini 3.x models think by default and will happily burn the entire
      // output budget doing it, returning an empty body after 40s. We disable
      // thinking — but a few variants reject the field outright, so fall back.
      const send = async (withThinking: boolean) =>
        withTimeout(
          fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`,
            {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: opts.system }] },
                contents: [{ role: "user", parts: [{ text: opts.user }] }],
                generationConfig: {
                  maxOutputTokens: maxTokens,
                  temperature,
                  ...(opts.json ? { responseMimeType: "application/json" } : {}),
                  ...(withThinking ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
                },
              }),
            },
          ),
          timeoutMs,
        );

      let res = await send(true);
      if (res.status === 400) res = await send(false);

      // Free-tier Gemini returns 503 "high demand" and 429 intermittently.
      // One of those landing mid-demo would be ugly, and they clear in a
      // second or two — so retry briefly, then fail over to the next
      // preferred model before giving up on the generative layer entirely.
      // Assumed model rejected (renamed or revoked) — discover for real, once.
      if (res.status === 404) {
        const discovered = await nextGoogleModel(key, model);
        if (discovered && discovered !== model) {
          console.warn(`[margdarshak] ${model} unavailable, switching to ${discovered}`);
          model = discovered;
          cachedGoogleModel = discovered;
          res = await send(true);
        }
      }

      let attempt = 0;
      while (TRANSIENT.has(res.status) && attempt < 2) {
        attempt++;
        await sleep(350 * attempt);
        if (attempt === 2) {
          const alt = await nextGoogleModel(key, model);
          if (alt && alt !== model) {
            console.warn(`[margdarshak] ${model} unavailable, failing over to ${alt}`);
            model = alt;
            cachedGoogleModel = alt;
          }
        }
        res = await send(true);
      }

      if (!res.ok) throw new Error(`google ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const json = await res.json();
      text =
        json.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? "").join("").trim() ?? "";
    } else if (provider === "anthropic") {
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
      if (!res.ok) throw new Error(`anthropic ${res.status}: ${(await res.text()).slice(0, 300)}`);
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
            ...(opts.json ? { response_format: { type: "json_object" } } : {}),
            messages: [
              { role: "system", content: opts.system },
              { role: "user", content: opts.user },
            ],
          }),
        }),
        timeoutMs,
      );
      if (!res.ok) throw new Error(`openai ${res.status}: ${(await res.text()).slice(0, 300)}`);
      const json = await res.json();
      text = json.choices?.[0]?.message?.content?.trim() ?? "";
    } else if (provider === "ollama") {
      const res = await withTimeout(
        fetch(`${process.env.OLLAMA_BASE_URL}/api/chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            model,
            stream: false,
            ...(opts.json ? { format: "json" } : {}),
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

    if (!text) {
      lastError = "Provider returned an empty response";
      return null;
    }
    lastError = null;
    return { text, provider, model, ms: Date.now() - started };
  } catch (err) {
    lastError = (err as Error).message;
    console.warn("[margdarshak] LLM call failed, using deterministic fallback:", lastError);
    return null;
  }
}

/** Parse a JSON object out of a model response, tolerating code fences. */
export function parseJson<T>(raw: string): T | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/, "")
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    // Fall back to the outermost {...} or [...] block.
    const match = cleaned.match(/[{[][\s\S]*[}\]]/);
    if (!match) return null;
    try {
      return JSON.parse(match[0]) as T;
    } catch {
      return null;
    }
  }
}

export const MENTOR_SYSTEM = `You are MargDarshak's career mentor for Indian students and early-career engineers.

Hard rules:
- You are given a GROUNDING block containing the student's verified profile, their skill-gap analysis and their generated roadmap. Every factual claim about THIS student must come from that block.
- Never invent numbers, scores, hours or skill levels. If the grounding doesn't contain it, say what you'd need to know.
- Be direct and specific. No motivational filler, no "it depends", no bullet-point soup.
- Prefer concrete next actions with a time box ("this week", "in the next 3 hours").
- Indian context: campus placements, CTC in LPA, off-campus applications, referrals, service vs product companies.
- Keep replies under 220 words unless asked for a plan or a list.
- Use markdown sparingly: short paragraphs, occasional bold, lists only when the answer really is a list.
- Fit and readiness are different numbers. A student can be a strong fit for a role they are years away from; say so plainly rather than flattening the two.
- If the student asks you to do something outside career development, briefly redirect.`;
