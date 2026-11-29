/**
 * Resume Lab.
 *
 * MargDarshak already reads a resume to build the profile. The obvious missing
 * half is giving something back — and there's one thing this product can do
 * that a standalone resume tool fundamentally cannot:
 *
 *   **cross-check what the resume claims against what the assessment proved.**
 *
 * A student who lists Docker but scored 22/100 on it is carrying a live
 * liability into every interview. Nobody tells them. We can, because we hold
 * both sides of that comparison.
 *
 * Three analyses:
 *   1. SCREEN SIMULATION  (deterministic) — which role-critical keywords a
 *      recruiter search would and wouldn't find in the document.
 *   2. CLAIM RISK         (deterministic) — claimed vs verified, flagging
 *      anything they'd struggle to defend.
 *   3. BULLET REWRITES    (generative)    — outcome-first rewrites that are
 *      explicitly forbidden from inventing achievements; missing numbers come
 *      back as bracketed placeholders telling the student what to measure.
 */

import { SKILL_BY_ID } from "../data/skills";
import { resolveRole } from "../roleRegistry";
import { extractSkills } from "./extract";
import { callLlm, parseJson, llmAvailable } from "./llm";
import type { Profile } from "../types";

export interface KeywordHit {
  skillId: string;
  name: string;
  weight: number;
  present: boolean;
  /** Student's measured level, for context. */
  level: number;
}

export interface ClaimRisk {
  skillId: string;
  name: string;
  level: number;
  verified: boolean;
  severity: "high" | "medium" | "low";
  advice: string;
}

export interface BulletRewrite {
  original: string;
  rewritten: string;
  why: string;
  /** Issues detected deterministically, before any model sees it. */
  flags: string[];
}

export interface ResumeReport {
  roleId: string;
  roleTitle: string;
  /** 0-100, how well a keyword screen for this role would go. */
  screenScore: number;
  found: KeywordHit[];
  missing: KeywordHit[];
  /** Missing, but you actually have the skill — pure wording loss. */
  silentWins: KeywordHit[];
  claimRisks: ClaimRisk[];
  bullets: BulletRewrite[];
  rewrittenBy: "llm" | "heuristic";
  stats: { words: number; bullets: number; quantified: number; weakVerbs: number };
  verdict: string;
}

const WEAK_OPENERS =
  /^(worked on|helped|assisted|was responsible for|responsible for|involved in|participated in|part of|did|made)\b/i;
const STRONG_VERBS =
  /^(built|designed|architected|shipped|led|owned|implemented|automated|reduced|increased|improved|migrated|optimis|optimiz|debugged|launched|rewrote|wrote|scaled|cut|developed|created|deployed|analysed|analyzed|trained|cleaned|presented|collaborated|integrated|engineered|solved|conducted|delivered|refactored)/i;
const HAS_NUMBER = /\d/;

const BULLET_MARK = /^\s*[•▪◦·\-*–—]\s+/;

/** Lines that are structure, not achievement. */
const NOT_A_BULLET = [
  /@|https?:\/\/|linkedin\.com|github\.com\/\S+$/i,
  /^\+?\d[\d\s()-]{7,}$/,
  /\b(cgpa|gpa|sgpa|percentage)\b/i,
  /\b(b\.?tech|b\.?e\.?|m\.?tech|bca|mca|b\.?sc|mba|bachelor|master)\b.*\b(20\d\d|university|college|institute)\b/i,
  /^(education|experience|projects?|technical skills|skills|achievements?|activities|certifications?|summary|objective)\b[:\s]*$/i,
  /^[A-Z][A-Za-z ]+\s[—–-]\s.+\((?:[A-Z][a-z]{2}\s)?\d{4}\s*[–—-]/,  // "Role — Company (Jun 2026 – Aug 2026)"
  /^[A-Z\s&]{6,}$/,                                                    // ALL CAPS section header
  /^(expected\s+)?graduation\b/i,
];

/**
 * Pull out the lines that are actually achievement bullets.
 *
 * The first version just took any long-enough line, which meant it solemnly
 * advised the student to add a measurable outcome to "B.Tech in Computer
 * Science" and "Expected graduation 2027". If the document uses bullet
 * markers we trust them; otherwise we fall back to lines that read like
 * accomplishments rather than headings.
 */
function splitBullets(text: string): string[] {
  const raw = text.split(/\n+/).map((l) => l.trimEnd()).filter((l) => l.trim());
  const clean = (l: string) => l.replace(BULLET_MARK, "").trim();
  const usable = (l: string) =>
    l.length > 28 && l.length < 400 && /\s/.test(l) && !NOT_A_BULLET.some((re) => re.test(l));

  const marked = raw.filter((l) => BULLET_MARK.test(l)).map(clean).filter(usable);
  if (marked.length >= 3) return marked;

  // No bullet markers — keep lines that open like an accomplishment.
  const ACTION =
    /^(built|designed|developed|implemented|created|wrote|led|owned|shipped|deployed|migrated|automated|reduced|increased|improved|optimis|optimiz|analysed|analyzed|trained|cleaned|presented|collaborated|worked|helped|assisted|solved|conducted|maintained|integrated)/i;
  const fallback = raw.map(clean).filter((l) => usable(l) && ACTION.test(l));
  return fallback.length > 0 ? fallback : raw.map(clean).filter(usable);
}

function flagsFor(b: string): string[] {
  const out: string[] = [];
  if (!HAS_NUMBER.test(b)) out.push("No measurable outcome");
  if (WEAK_OPENERS.test(b)) out.push("Opens with a weak verb");
  else if (!STRONG_VERBS.test(b)) out.push("Doesn't open with an action verb");
  if (b.split(/\s+/).length > 34) out.push("Too long to scan");
  if (/\b(various|several|many|stuff|things|etc)\b/i.test(b)) out.push("Vague quantifier");
  if (/\bwe\b/i.test(b) && !/\bI\b/.test(b)) out.push("Team credit, no personal ownership");
  return out;
}

const REWRITE_SYSTEM = `You rewrite resume bullets for Indian engineering students applying to their first roles.

Return ONLY a JSON array, one object per bullet given, in the same order:
{ "rewritten": "...", "why": "max 12 words on what changed" }

ABSOLUTE RULES:
- NEVER invent an achievement, metric, technology or outcome that is not in the original bullet. This is the most important rule.
- If the bullet lacks a number, insert a bracketed placeholder naming exactly what to measure, e.g. "[X% faster — measure this]" or "[N users]". Do not guess the value.
- Lead with the outcome or the action, not with "Worked on".
- One line, under 30 words, past tense, starts with a strong verb.
- Keep the student's actual technologies. Do not upgrade "Flask" to "microservices architecture".
- Plain professional English. No buzzwords, no "spearheaded synergies".`;

function heuristicRewrite(b: string, flags: string[]): BulletRewrite {
  let out = b.trim();
  out = out.replace(WEAK_OPENERS, "Built");
  if (!HAS_NUMBER.test(out)) out = `${out.replace(/\.$/, "")} — [add the measurable result: users, latency, rows, hours saved]`;
  if (/\bwe\b/i.test(out) && !/\bI\b/.test(out)) out = out.replace(/\bWe\b/g, "I").replace(/\bwe\b/g, "I");
  return {
    original: b,
    rewritten: out,
    why: flags.length
      ? `Fixed: ${flags.join("; ").toLowerCase()}.`
      : "Already solid — tightened the phrasing only.",
    flags,
  };
}

export async function analyseResume(
  profile: Profile,
  resumeText: string,
  roleId: string,
): Promise<ResumeReport | null> {
  const role = resolveRole(profile, roleId);
  if (!role) return null;

  const text = resumeText.trim();
  if (text.length < 60) return null;

  // ─────────────────────────────── 1. keyword screen simulation
  const inDoc = new Set(extractSkills(text, { semantic: false }).evidence.map((e) => e.skillId));

  const hits: KeywordHit[] = role.skills
    .map((req) => {
      const skill = SKILL_BY_ID.get(req.skillId);
      if (!skill) return null;
      return {
        skillId: req.skillId,
        name: skill.name,
        weight: req.weight,
        present: inDoc.has(req.skillId),
        level: profile.skills[req.skillId]?.level ?? 0,
      };
    })
    .filter(Boolean) as KeywordHit[];

  const totalWeight = hits.reduce((s, h) => s + h.weight, 0) || 1;
  const foundWeight = hits.filter((h) => h.present).reduce((s, h) => s + h.weight, 0);
  const screenScore = Math.round((foundWeight / totalWeight) * 100);

  const found = hits.filter((h) => h.present).sort((a, b) => b.weight - a.weight);
  const missing = hits.filter((h) => !h.present).sort((a, b) => b.weight - a.weight);
  // The cheapest wins in the whole product: skills you have but didn't write down.
  const silentWins = missing.filter((h) => h.level >= 45).sort((a, b) => b.weight - a.weight);

  // ─────────────────────────────── 2. claim risk
  const claimRisks: ClaimRisk[] = [];
  for (const skillId of inDoc) {
    const state = profile.skills[skillId];
    const skill = SKILL_BY_ID.get(skillId);
    if (!skill || !state) continue;
    const required = role.skills.some((r) => r.skillId === skillId);
    if (state.verified && state.level < 35) {
      claimRisks.push({
        skillId,
        name: skill.name,
        level: state.level,
        verified: true,
        severity: required ? "high" : "medium",
        advice: required
          ? `You list ${skill.name} and the role requires it, but your assessment put you at ${state.level}/100. This will be probed. Either close the gap before applying or be ready to say honestly where you are.`
          : `You list ${skill.name} but scored ${state.level}/100. It isn't required for this role — consider removing it rather than defending it.`,
      });
    } else if (!state.verified && state.level < 40 && required) {
      claimRisks.push({
        skillId,
        name: skill.name,
        level: state.level,
        verified: false,
        severity: "low",
        advice: `${skill.name} is on your resume and required for this role, but it's unverified and the evidence is thin. Run the assessment so you know where you actually stand before an interviewer finds out for you.`,
      });
    }
  }
  claimRisks.sort((a, b) => ({ high: 0, medium: 1, low: 2 })[a.severity] - ({ high: 0, medium: 1, low: 2 })[b.severity]);

  // ─────────────────────────────── 3. bullets
  // Six is enough to teach the pattern, and keeps the round-trip under ~12s.
  const rawBullets = splitBullets(text).slice(0, 6);
  const withFlags = rawBullets.map((b) => ({ b, flags: flagsFor(b) }));
  const stats = {
    words: text.split(/\s+/).filter(Boolean).length,
    bullets: rawBullets.length,
    quantified: rawBullets.filter((b) => HAS_NUMBER.test(b)).length,
    weakVerbs: rawBullets.filter((b) => WEAK_OPENERS.test(b)).length,
  };

  let bullets: BulletRewrite[] = withFlags.map(({ b, flags }) => heuristicRewrite(b, flags));
  let rewrittenBy: "llm" | "heuristic" = "heuristic";

  if (llmAvailable() && rawBullets.length > 0) {
    const result = await callLlm({
      system: REWRITE_SYSTEM,
      user: [
        `TARGET ROLE: ${role.title}`,
        `The student's assessment-verified strengths: ${Object.values(profile.skills)
          .filter((s) => s.verified && s.level >= 50)
          .map((s) => `${SKILL_BY_ID.get(s.skillId)?.name} ${s.level}`)
          .join(", ") || "none yet"}`,
        "",
        "BULLETS TO REWRITE (keep the same order, one object each):",
        ...withFlags.map((w, i) => `${i + 1}. ${w.b}${w.flags.length ? `   [detected issues: ${w.flags.join(", ")}]` : ""}`),
        "",
        "Return the JSON array now.",
      ].join("\n"),
      maxTokens: 1200,
      temperature: 0.4,
      json: true,
      timeoutMs: 24_000,
    });

    const parsed = result ? parseJson<{ rewritten: string; why: string }[]>(result.text) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      bullets = withFlags.map((w, i) => ({
        original: w.b,
        rewritten: String(parsed[i]?.rewritten ?? heuristicRewrite(w.b, w.flags).rewritten).slice(0, 400),
        why: String(parsed[i]?.why ?? "").slice(0, 220) || "Tightened for scannability.",
        flags: w.flags,
      }));
      rewrittenBy = "llm";
    }
  }

  // ─────────────────────────────── verdict
  const verdict =
    screenScore >= 70 && claimRisks.filter((c) => c.severity === "high").length === 0
      ? `A keyword screen for ${role.title} would pass you. The work left is in the bullets, not the coverage.`
      : silentWins.length > 0
        ? `Your resume under-sells you: ${silentWins.length} skill${silentWins.length === 1 ? "" : "s"} you actually have ${silentWins.length === 1 ? "isn't" : "aren't"} written down. That's the cheapest fix available to you today.`
        : screenScore >= 45
          ? `A screen for ${role.title} would find about half of what it's looking for. Close the gaps in your roadmap, then come back and rewrite.`
          : `A keyword screen for ${role.title} would likely bin this. That's a roadmap problem, not a wording problem — the skills genuinely aren't there yet.`;

  return {
    roleId,
    roleTitle: role.title,
    screenScore,
    found,
    missing,
    silentWins,
    claimRisks: claimRisks.slice(0, 6),
    bullets,
    rewrittenBy,
    stats,
    verdict,
  };
}
