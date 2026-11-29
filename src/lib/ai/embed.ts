/**
 * A tiny, dependency-free semantic text encoder.
 *
 * MargDarshak has to run with zero API keys and zero model downloads (a judge
 * should be able to `npm i && npm run dev` and see everything work), so we
 * build our own vector space instead of calling an embedding API:
 *
 *   1. Tokenise into unigrams + bigrams + character 4-grams (handles typos and
 *      morphology like "containerisation" vs "containers").
 *   2. Weight each term by IDF computed over our own corpus (skills, roles,
 *      projects) — terms that appear in every document carry no signal.
 *   3. Hash terms into a fixed 384-dim space and L2-normalise.
 *
 * Cosine similarity in that space is what powers semantic skill extraction
 * from a resume or a job description when a literal alias match misses.
 */

import { SKILLS } from "../data/skills";
import { ROLES } from "../data/roles";
import { PROJECTS } from "../data/projects";

export const DIM = 384;

const STOP = new Set(
  ("a an the and or of to in for on with at by from is are was were be been being as that this it its" +
    " i we you they he she our your their my me us them have has had do does did not no so such than then" +
    " there here will would can could should may might must about into over under between across per via" +
    " using use used uses work working works experience years year month months team teams project projects")
    .split(/\s+/),
);

export function normaliseText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9+#./\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function wordTokens(text: string): string[] {
  return normaliseText(text)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP.has(w));
}

function charGrams(word: string, n = 4): string[] {
  if (word.length <= n) return [`#${word}`];
  const out: string[] = [];
  const padded = `^${word}$`;
  for (let i = 0; i + n <= padded.length; i++) out.push(`#${padded.slice(i, i + n)}`);
  return out;
}

/** Full term list for a document: unigrams, bigrams, char-grams. */
export function terms(text: string): string[] {
  const words = wordTokens(text);
  const out: string[] = [];
  for (let i = 0; i < words.length; i++) {
    out.push(words[i]);
    if (i + 1 < words.length) out.push(`${words[i]}_${words[i + 1]}`);
    if (words[i].length > 3) out.push(...charGrams(words[i]));
  }
  return out;
}

/** FNV-1a — fast, well-distributed, and deterministic across runs. */
function hash32(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

// ---------------------------------------------------------------- IDF corpus

function buildCorpus(): string[] {
  const docs: string[] = [];
  for (const s of SKILLS) docs.push(`${s.name} ${s.aliases.join(" ")} ${s.blurb} ${s.category}`);
  for (const r of ROLES)
    docs.push(`${r.title} ${r.altTitles.join(" ")} ${r.summary} ${r.dayInLife.join(" ")} ${r.family}`);
  for (const p of PROJECTS) docs.push(`${p.title} ${p.summary} ${p.deliverables.join(" ")}`);
  return docs;
}

const CORPUS = buildCorpus();

const IDF: Map<string, number> = (() => {
  const df = new Map<string, number>();
  for (const doc of CORPUS) {
    const seen = new Set(terms(doc));
    for (const t of seen) df.set(t, (df.get(t) ?? 0) + 1);
  }
  const N = CORPUS.length;
  const map = new Map<string, number>();
  for (const [t, d] of df) map.set(t, Math.log((N + 1) / (d + 0.5)));
  return map;
})();

/** Unseen terms are rare by definition, so they get the ceiling weight. */
const DEFAULT_IDF = Math.log(CORPUS.length + 1);

export function idf(term: string): number {
  return IDF.get(term) ?? DEFAULT_IDF;
}

// ------------------------------------------------------------------ encoding

export function embed(text: string): Float32Array {
  const vec = new Float32Array(DIM);
  if (!text) return vec;
  const tf = new Map<string, number>();
  for (const t of terms(text)) tf.set(t, (tf.get(t) ?? 0) + 1);

  for (const [t, count] of tf) {
    // Sub-linear TF damping keeps repeated buzzwords from dominating.
    const w = (1 + Math.log(count)) * idf(t);
    const h = hash32(t);
    const slot = h % DIM;
    // Signed hashing halves collision bias.
    const sign = (h >>> 31) & 1 ? -1 : 1;
    vec[slot] += sign * w;
  }

  let norm = 0;
  for (let i = 0; i < DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm);
  if (norm > 0) for (let i = 0; i < DIM; i++) vec[i] /= norm;
  return vec;
}

export function cosine(a: Float32Array, b: Float32Array): number {
  let dot = 0;
  for (let i = 0; i < DIM; i++) dot += a[i] * b[i];
  return dot;
}

// --------------------------------------------------- precomputed skill space

export interface SkillVector {
  skillId: string;
  vec: Float32Array;
}

export const SKILL_VECTORS: SkillVector[] = SKILLS.map((s) => ({
  skillId: s.id,
  // Name and aliases are the strongest signal, so they are repeated.
  vec: embed(`${s.name} ${s.name} ${s.aliases.join(" ")} ${s.aliases.join(" ")} ${s.blurb}`),
}));

export const ROLE_VECTORS = ROLES.map((r) => ({
  roleId: r.id,
  vec: embed(
    `${r.title} ${r.title} ${r.altTitles.join(" ")} ${r.summary} ${r.dayInLife.join(" ")} ${r.interestTags.join(" ")}`,
  ),
}));

/** Nearest skills to an arbitrary phrase. */
export function nearestSkills(text: string, k = 5, floor = 0.18): { skillId: string; score: number }[] {
  const v = embed(text);
  return SKILL_VECTORS.map((s) => ({ skillId: s.skillId, score: cosine(v, s.vec) }))
    .filter((s) => s.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}

/** Nearest roles to an arbitrary phrase (used by the "describe your dream job" box). */
export function nearestRoles(text: string, k = 5, floor = 0.12): { roleId: string; score: number }[] {
  const v = embed(text);
  return ROLE_VECTORS.map((r) => ({ roleId: r.roleId, score: cosine(v, r.vec) }))
    .filter((r) => r.score >= floor)
    .sort((a, b) => b.score - a.score)
    .slice(0, k);
}
