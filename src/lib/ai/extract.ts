/**
 * Evidence extraction.
 *
 * Turns unstructured text (a resume, a job description, a "tell me what you've
 * built" paragraph) into skill signals with a level estimate, a confidence and
 * a quoted snippet. Two passes:
 *
 *   Pass 1 — lexical: word-boundary matching against the skill name + alias
 *            table. High precision, gives us the quote for the UI.
 *   Pass 2 — semantic: every sentence we failed to attribute is embedded and
 *            compared against the skill vector space, so "built a service that
 *            processes 2M events through a broker" can surface message-queues
 *            even though no alias literally appears.
 *
 * Proficiency is then estimated from surrounding *cue* language. "Led the
 * migration of" is not the same claim as "familiar with", and a resume that
 * says "3 years" is making a stronger claim than one that says "learning".
 */

import { SKILLS, SKILL_BY_ID } from "../data/skills";
import { cosine, embed, SKILL_VECTORS, normaliseText } from "./embed";
import type { ExtractedEvidence } from "../types";

interface CueBand {
  level: number;
  weight: number;
  patterns: RegExp[];
}

/** Ordered strongest -> weakest; first match wins. */
const CUE_BANDS: CueBand[] = [
  {
    level: 82,
    weight: 1.0,
    patterns: [
      /\b(architected|led|owned|spearheaded|mentored|authored)\b/,
      /\b(\d+(\.\d+)?)\s*\+?\s*(years|yrs)\b/,
      /\b(expert|advanced|proficient|production|at scale|in production)\b/,
    ],
  },
  {
    level: 68,
    weight: 0.9,
    patterns: [
      /\b(built|developed|implemented|designed|engineered|deployed|shipped|migrated|optimis|optimiz|refactored)\w*\b/,
      /\b(\d+)\s*(months)\b/,
      /\b(internship|intern|freelance|contributed)\b/,
    ],
  },
  {
    level: 54,
    weight: 0.75,
    patterns: [
      /\b(used|worked with|integrated|wrote|created|maintained|collaborated)\b/,
      /\b(coursework|academic project|college project|hackathon)\b/,
    ],
  },
  {
    level: 38,
    weight: 0.55,
    patterns: [
      /\b(familiar|exposure|basic|beginner|learning|currently learning|exploring|self-taught|studying)\b/,
    ],
  },
];

/** Default when a skill is just listed in a "Skills:" block with no verb. */
const BARE_MENTION_LEVEL = 48;
const BARE_MENTION_WEIGHT = 0.5;

function splitSentences(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split(/(?<=[.!?;:])\s+|\n+|•|·|●|•|\|/g)
    .map((s) => s.trim())
    .filter((s) => s.length > 2);
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Alias -> skillId, longest alias first so "react native" beats "react". */
const ALIAS_INDEX: { needle: string; skillId: string; re: RegExp; specificity: number }[] = (() => {
  const rows: { needle: string; skillId: string; re: RegExp; specificity: number }[] = [];
  for (const s of SKILLS) {
    const names = [s.name, ...s.aliases];
    for (const raw of names) {
      const needle = normaliseText(raw);
      if (!needle || needle.length < 2) continue;
      // \b doesn't play nicely with +, # or . so we bound manually.
      rows.push({
        needle,
        skillId: s.id,
        re: new RegExp(`(^|[^a-z0-9+#])${escapeRe(needle)}($|[^a-z0-9+#])`, "i"),
        specificity: needle.length,
      });
    }
  }
  return rows.sort((a, b) => b.specificity - a.specificity);
})();

function cueFor(sentence: string): { level: number; weight: number } {
  for (const band of CUE_BANDS) {
    if (band.patterns.some((p) => p.test(sentence))) {
      return { level: band.level, weight: band.weight };
    }
  }
  return { level: BARE_MENTION_LEVEL, weight: BARE_MENTION_WEIGHT };
}

/** A "Skills: a, b, c" style line — a list, not a claim of depth. */
function looksLikeSkillList(sentence: string): boolean {
  const commas = (sentence.match(/,/g) ?? []).length;
  return commas >= 3 && sentence.length < 260;
}

function truncate(s: string, n = 150): string {
  const clean = s.replace(/\s+/g, " ").trim();
  return clean.length <= n ? clean : `${clean.slice(0, n - 1)}…`;
}

export interface ExtractionReport {
  evidence: ExtractedEvidence[];
  sentences: number;
  lexicalHits: number;
  semanticHits: number;
  unmatchedHighlights: string[];
}

export function extractSkills(text: string, opts?: { semantic?: boolean }): ExtractionReport {
  const semantic = opts?.semantic ?? true;
  const sentences = splitSentences(text);
  const normSentences = sentences.map((s) => normaliseText(s));

  // skillId -> accumulating weighted evidence
  const acc = new Map<
    string,
    { num: number; den: number; best: number; snippets: string[]; method: ExtractedEvidence["method"] }
  >();
  const attributed = new Set<number>();
  let lexicalHits = 0;

  // ------------------------------------------------------------- pass 1
  for (let i = 0; i < sentences.length; i++) {
    const norm = normSentences[i];
    if (!norm) continue;
    const isList = looksLikeSkillList(sentences[i]);
    const cue = isList
      ? { level: BARE_MENTION_LEVEL + 4, weight: BARE_MENTION_WEIGHT }
      : cueFor(norm);

    const matchedHere = new Set<string>();
    for (const entry of ALIAS_INDEX) {
      if (matchedHere.has(entry.skillId)) continue;
      if (!norm.includes(entry.needle)) continue;
      if (!entry.re.test(norm)) continue;
      matchedHere.add(entry.skillId);
      lexicalHits++;
      const cur = acc.get(entry.skillId) ?? {
        num: 0,
        den: 0,
        best: 0,
        snippets: [],
        method: "lexical" as const,
      };
      cur.num += cue.level * cue.weight;
      cur.den += cue.weight;
      cur.best = Math.max(cur.best, cue.level);
      if (cur.snippets.length < 3) cur.snippets.push(truncate(sentences[i]));
      cur.method = "lexical";
      acc.set(entry.skillId, cur);
    }
    if (matchedHere.size > 0) attributed.add(i);
  }

  // ------------------------------------------------------------- pass 2
  let semanticHits = 0;
  const unmatchedHighlights: string[] = [];
  if (semantic) {
    for (let i = 0; i < sentences.length; i++) {
      if (attributed.has(i)) continue;
      const s = sentences[i];
      if (s.length < 28) continue; // too short to carry meaning
      const v = embed(s);
      let best: { skillId: string; score: number } | null = null;
      for (const sv of SKILL_VECTORS) {
        const score = cosine(v, sv.vec);
        if (!best || score > best.score) best = { skillId: sv.skillId, score };
      }
      if (best && best.score >= 0.26) {
        semanticHits++;
        const cue = cueFor(normSentences[i]);
        // Semantic matches are softer evidence than a literal mention.
        const w = cue.weight * 0.55 * Math.min(1, best.score / 0.42);
        const cur = acc.get(best.skillId) ?? {
          num: 0,
          den: 0,
          best: 0,
          snippets: [],
          method: "semantic" as const,
        };
        cur.num += cue.level * w;
        cur.den += w;
        cur.best = Math.max(cur.best, cue.level * 0.9);
        if (cur.snippets.length < 3) cur.snippets.push(truncate(s));
        acc.set(best.skillId, cur);
      } else if (s.length > 40 && unmatchedHighlights.length < 6) {
        unmatchedHighlights.push(truncate(s, 110));
      }
    }
  }

  // --------------------------------------------------------------- score
  const evidence: ExtractedEvidence[] = [];
  for (const [skillId, a] of acc) {
    const skill = SKILL_BY_ID.get(skillId);
    if (!skill || a.den === 0) continue;
    const weighted = a.num / a.den;
    // Repeated independent mentions raise both the level and our confidence.
    const mentionBoost = Math.min(10, (a.den - 1) * 4);
    const level = Math.max(0, Math.min(92, Math.round(weighted * 0.75 + a.best * 0.25 + mentionBoost)));
    const confidence = Math.min(0.72, 0.26 + a.den * 0.16);
    evidence.push({
      skillId,
      name: skill.name,
      level,
      confidence: Number(confidence.toFixed(2)),
      snippet: a.snippets[0] ?? "",
      method: a.method,
    });
  }

  evidence.sort((x, y) => y.level * y.confidence - x.level * x.confidence);

  return {
    evidence,
    sentences: sentences.length,
    lexicalHits,
    semanticHits,
    unmatchedHighlights,
  };
}

// ------------------------------------------------------- profile extraction

export interface ProfileHints {
  name?: string;
  email?: string;
  degree?: string;
  branch?: string;
  gradYear?: number;
  institute?: string;
  cgpa?: string;
  github?: string;
}

const BRANCHES: [RegExp, string][] = [
  [/computer science|cse\b|c\.s\.e/i, "Computer Science"],
  [/information technology|\bit\b branch|\bi\.t\b/i, "Information Technology"],
  [/electronics and communication|\bece\b/i, "Electronics & Communication"],
  [/electrical|\beee\b/i, "Electrical"],
  [/mechanical|\bmech\b/i, "Mechanical"],
  [/civil engineering/i, "Civil"],
  [/data science/i, "Data Science"],
  [/artificial intelligence|\bai&ml\b|ai and ml|\baiml\b/i, "AI & ML"],
  [/\bbba\b|business administration/i, "Business Administration"],
  [/\bbcom\b|b\.com|commerce/i, "Commerce"],
  [/\bmba\b/i, "MBA"],
];

const DEGREES: [RegExp, string][] = [
  [/b\.?\s?tech|bachelor of technology/i, "B.Tech"],
  [/b\.?\s?e\b|bachelor of engineering/i, "B.E."],
  [/m\.?\s?tech/i, "M.Tech"],
  [/\bbca\b/i, "BCA"],
  [/\bmca\b/i, "MCA"],
  [/\bb\.?\s?sc\b/i, "B.Sc"],
  [/\bm\.?\s?sc\b/i, "M.Sc"],
  [/\bmba\b/i, "MBA"],
  [/\bbba\b/i, "BBA"],
  [/\bb\.?\s?com\b/i, "B.Com"],
];

export function extractProfileHints(text: string): ProfileHints {
  const hints: ProfileHints = {};
  const email = text.match(/[\w.+-]+@[\w-]+\.[\w.]{2,}/);
  if (email) hints.email = email[0];

  const gh = text.match(/github\.com\/([A-Za-z0-9-]{1,39})/i);
  if (gh) hints.github = gh[1];

  for (const [re, label] of DEGREES) if (re.test(text)) { hints.degree = label; break; }
  for (const [re, label] of BRANCHES) if (re.test(text)) { hints.branch = label; break; }

  const year = text.match(/\b(20[2-3]\d)\b/g);
  if (year) {
    const years = year.map(Number).filter((y) => y >= 2024 && y <= 2035);
    if (years.length) hints.gradYear = Math.max(...years);
  }

  const cgpa = text.match(/\b(?:cgpa|gpa|sgpa)\s*[:\-–]?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:\/\s*10)?/i);
  if (cgpa) hints.cgpa = cgpa[1];

  const inst = text.match(/([A-Z][A-Za-z.&'\- ]{4,60}(?:Institute|University|College|Academy|School) of [A-Za-z ]{3,40}|[A-Z][A-Za-z.&'\- ]{4,60}(?:University|College|Institute))/);
  if (inst) hints.institute = inst[1].trim();

  // Name: first non-empty line that looks like a person, not a heading.
  const firstLines = text.split(/\n/).map((l) => l.trim()).filter(Boolean).slice(0, 4);
  for (const line of firstLines) {
    if (line.length > 48 || /@|http|\d{5}/.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 4 && words.every((w) => /^[A-Za-z.'-]+$/.test(w))) {
      hints.name = line.replace(/\s+/g, " ");
      break;
    }
  }
  return hints;
}
