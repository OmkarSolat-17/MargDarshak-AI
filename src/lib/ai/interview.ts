/**
 * AI mock interview.
 *
 * Mission item 7 of the problem statement — "Prepare for Opportunities" — is
 * the one most career tools answer with a static list of "top 50 questions".
 * That's a search result, not preparation.
 *
 * This generates questions from *this* student's actual profile: their target
 * role, their verified strengths (so the interviewer can probe depth), their
 * critical gaps (so they feel the questions they'd currently fail), and the
 * projects in their own roadmap. Then it grades free-text answers against a
 * rubric and returns specific, actionable feedback.
 *
 * Deterministic fallback: a curated question bank selected by the same
 * profile signals, plus a heuristic rubric scorer that measures the things
 * that actually separate good answers from bad ones — structure, concrete
 * evidence, quantification, and ownership language.
 */

import { resolveRole } from "../roleRegistry";
import { SKILL_BY_ID } from "../data/skills";
import { PROJECT_BY_ID } from "../data/projects";
import { analyseGap } from "./gap";
import { generateRoadmap } from "./planner";
import { callLlm, parseJson, llmAvailable } from "./llm";
import type { Profile } from "../types";

export type QuestionKind = "behavioural" | "technical" | "system-design" | "project" | "role-fit";

export interface InterviewQuestion {
  id: string;
  kind: QuestionKind;
  question: string;
  /** Why this question was chosen for this student. */
  because: string;
  /** What a strong answer contains. */
  lookingFor: string[];
  skillId?: string;
  difficulty: "warm-up" | "standard" | "stretch";
}

export interface AnswerGrade {
  score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
  rubric: { label: string; score: number; note: string }[];
  gradedBy: "llm" | "heuristic";
}

// ───────────────────────────────────────────────── question generation

const QUESTION_SYSTEM = `You are a senior engineer conducting a mock interview for an Indian early-career candidate.

Return ONLY a JSON array of question objects, each:
{
  "kind": "behavioural" | "technical" | "system-design" | "project" | "role-fit",
  "question": "the question, asked exactly as an interviewer would say it",
  "because": "one sentence: why THIS candidate is being asked THIS, referencing their specific profile",
  "lookingFor": ["3 short things a strong answer contains, max 14 words each"],
  "skillId": "optional skill id from the provided list",
  "difficulty": "warm-up" | "standard" | "stretch"
}

Rules:
- Ask about what the candidate CLAIMS, and probe the gaps that matter for the role.
- Mix: 1 warm-up, 2-3 technical/system-design on role-critical skills, 1-2 behavioural, 1 about their own project.
- Questions must be answerable in 2-4 minutes of speech. No multi-part monsters.
- Be realistic for Indian hiring loops: service companies, product startups, campus placement rounds.
- Never ask something the grounding shows they obviously cannot attempt — pitch at their level, one notch above.`;

function fallbackQuestions(profile: Profile, roleId: string, count: number): InterviewQuestion[] {
  const role = resolveRole(profile, roleId);
  const gap = analyseGap(profile, roleId);
  const roadmap = generateRoadmap(profile, roleId);
  const strong = Object.values(profile.skills)
    .filter((s) => s.level >= 55)
    .sort((a, b) => b.level - a.level);

  const out: InterviewQuestion[] = [];
  const title = role?.title ?? "this role";

  out.push({
    id: "q-warmup",
    kind: "role-fit",
    question: `Walk me through your background in two minutes, and tell me why ${title}.`,
    because: "Every loop opens with this, and most candidates waste it narrating their resume chronologically.",
    lookingFor: [
      "A thesis sentence, not a timeline",
      "Two or three concrete pieces of evidence",
      "A specific reason for this role, not a generic one",
      "Under two minutes",
    ],
    difficulty: "warm-up",
  });

  const topStrength = strong[0];
  if (topStrength) {
    const s = SKILL_BY_ID.get(topStrength.skillId);
    out.push({
      id: `q-depth-${topStrength.skillId}`,
      kind: "technical",
      question: `You've listed ${s?.name}. Describe the hardest problem you've solved with it, and what you'd do differently now.`,
      because: `${s?.name} is your strongest claim (${topStrength.level}/100), so an interviewer will probe exactly here.`,
      lookingFor: [
        "A specific problem, not a category",
        "The decision you made and the alternatives you rejected",
        "A measurable outcome",
        "Genuine hindsight, not false modesty",
      ],
      skillId: topStrength.skillId,
      difficulty: "standard",
    });
  }

  for (const g of gap.gaps.filter((x) => x.kind === "technical").slice(0, 2)) {
    out.push({
      id: `q-gap-${g.skillId}`,
      kind: g.skillId === "system-design" ? "system-design" : "technical",
      question: `How would you approach a task that required ${g.name}? Be honest about what you'd need to learn first.`,
      because: `${g.name} is a ${g.tier} gap for ${title} — you're at ${g.current}/${g.target}, so this will come up.`,
      lookingFor: [
        "Honest calibration about what you do and don't know",
        "A credible plan to close the gap fast",
        "Transfer from something adjacent you do know",
        "No bluffing — interviewers can tell",
      ],
      skillId: g.skillId,
      difficulty: "stretch",
    });
  }

  const proj = roadmap.projects[0] ? PROJECT_BY_ID.get(roadmap.projects[0].projectId) : undefined;
  if (proj) {
    out.push({
      id: "q-project",
      kind: "project",
      question: `Suppose you've built "${proj.title}". Take me through your design decisions and the trade-offs you made.`,
      because: "This is the first project in your roadmap — rehearse defending it before you've even built it.",
      lookingFor: [
        "A clear problem statement first",
        "At least one trade-off with both sides acknowledged",
        "What broke and how you found it",
        "What you'd change at ten times the scale",
      ],
      difficulty: "standard",
    });
  }

  out.push({
    id: "q-behavioural-conflict",
    kind: "behavioural",
    question: "Tell me about a time you disagreed with a teammate on a technical decision. What happened?",
    because: "Behavioural rounds reject more candidates than technical ones at entry level, and this is the most common prompt.",
    lookingFor: [
      "STAR structure without announcing it",
      "The other person's reasoning, stated fairly",
      "How the decision actually got made",
      "What you learned — ideally that you were partly wrong",
    ],
    difficulty: "standard",
  });

  out.push({
    id: "q-behavioural-failure",
    kind: "behavioural",
    question: "Describe something you shipped that didn't work out. What did you do about it?",
    because: "Tests whether you can own a failure without either over-apologising or blaming the team.",
    lookingFor: [
      "A real failure with real consequences",
      "Your specific contribution to it",
      "The concrete fix or mitigation",
      "A changed behaviour since",
    ],
    difficulty: "standard",
  });

  return out.slice(0, count);
}

export async function generateQuestions(
  profile: Profile,
  roleId: string,
  count = 6,
): Promise<{ questions: InterviewQuestion[]; source: "llm" | "bank" }> {
  const fallback = fallbackQuestions(profile, roleId, count);
  if (!llmAvailable()) return { questions: fallback, source: "bank" };

  const role = resolveRole(profile, roleId);
  const gap = analyseGap(profile, roleId);
  const roadmap = generateRoadmap(profile, roleId);
  const strong = Object.values(profile.skills)
    .filter((s) => s.level >= 50)
    .sort((a, b) => b.level - a.level)
    .slice(0, 8)
    .map((s) => `${SKILL_BY_ID.get(s.skillId)?.name} ${s.level}${s.verified ? " (verified)" : ""}`);

  const result = await callLlm({
    system: QUESTION_SYSTEM,
    user: [
      `TARGET ROLE: ${role?.title ?? roleId} — ${role?.summary ?? ""}`,
      `Day to day: ${role?.dayInLife.join("; ")}`,
      "",
      `CANDIDATE: ${profile.education.degree} ${profile.education.branch}, graduating ${profile.education.gradYear}.`,
      `Readiness stage for this role: ${gap.stageNow.label} (${gap.coverage}% of the hiring bar).`,
      `Strongest skills: ${strong.join(", ") || "none recorded"}`,
      `Critical gaps: ${gap.gaps.slice(0, 6).map((g) => `${g.name} (${g.current}/${g.target})`).join(", ")}`,
      `Roadmap projects: ${roadmap.projects.map((p) => PROJECT_BY_ID.get(p.projectId)?.title).filter(Boolean).join(", ") || "none yet"}`,
      "",
      `Valid skillId values: ${role?.skills.map((s) => s.skillId).join(", ")}`,
      "",
      `Generate exactly ${count} questions as a JSON array.`,
    ].join("\n"),
    maxTokens: 1700,
    temperature: 0.7,
    json: true,
    timeoutMs: 40_000,
  });

  if (!result) return { questions: fallback, source: "bank" };

  const parsed = parseJson<InterviewQuestion[]>(result.text);
  const arr = Array.isArray(parsed) ? parsed : null;
  if (!arr || arr.length === 0) return { questions: fallback, source: "bank" };

  const cleaned = arr
    .filter((q) => typeof q?.question === "string" && q.question.length > 12)
    .slice(0, count)
    .map((q, i) => ({
      id: `llm-q${i}`,
      kind: (["behavioural", "technical", "system-design", "project", "role-fit"].includes(q.kind)
        ? q.kind
        : "technical") as QuestionKind,
      question: String(q.question).slice(0, 400),
      because: String(q.because ?? "").slice(0, 240),
      lookingFor: (Array.isArray(q.lookingFor) ? q.lookingFor : []).slice(0, 5).map((x) => String(x).slice(0, 140)),
      skillId: q.skillId && SKILL_BY_ID.has(q.skillId) ? q.skillId : undefined,
      difficulty: (["warm-up", "standard", "stretch"].includes(q.difficulty as string)
        ? q.difficulty
        : "standard") as InterviewQuestion["difficulty"],
    }));

  return cleaned.length >= 3 ? { questions: cleaned, source: "llm" } : { questions: fallback, source: "bank" };
}

// ─────────────────────────────────────────────────────────── grading

const GRADE_SYSTEM = `You are grading a mock interview answer from an Indian early-career candidate. Be useful, not kind — but never cruel.

Return ONLY JSON:
{
  "score": 0-100,
  "verdict": "one blunt sentence on whether this answer would pass",
  "strengths": ["up to 3, specific to what they actually said"],
  "improvements": ["up to 3, each an concrete rewrite instruction, not a platitude"],
  "rubric": [
    {"label":"Structure","score":0-100,"note":"..."},
    {"label":"Specific evidence","score":0-100,"note":"..."},
    {"label":"Technical depth","score":0-100,"note":"..."},
    {"label":"Ownership","score":0-100,"note":"..."}
  ],
  "modelAnswer": "a 90-120 word answer that would score ~90, written in the candidate's voice using THEIR context where known"
}

Rules:
- Quote their actual words when praising or criticising.
- "Be more specific" is useless. Say exactly what number, name or outcome is missing.
- A short honest answer beats a long vague one — score accordingly.
- If they clearly bluffed, say so.`;

/** Heuristic rubric scorer used when no model is configured. */
function heuristicGrade(answer: string, q: InterviewQuestion): AnswerGrade {
  const text = answer.trim();
  const words = text.split(/\s+/).filter(Boolean);
  const lower = text.toLowerCase();

  const hasNumbers = /\b\d+(\.\d+)?\s*(%|ms|s\b|x\b|k\b|users|requests|rows|hours|weeks|people)?/i.test(text);
  const structureCues = ["first", "then", "so ", "because", "the problem", "the result", "we decided", "i chose"];
  const structureHits = structureCues.filter((c) => lower.includes(c)).length;
  const ownershipHits = (lower.match(/\bi\s(built|wrote|designed|decided|fixed|led|chose|shipped|debugged)/g) ?? []).length;
  const vagueHits = (lower.match(/\b(stuff|things|etc|various|some kind of|basically|a lot of)\b/g) ?? []).length;
  const technicalTerms = (lower.match(/\b(api|database|index|cache|latency|complexity|schema|test|deploy|model|query|async|thread|memory)\b/g) ?? []).length;

  const lengthScore =
    words.length < 25 ? 30 : words.length < 60 ? 65 : words.length < 220 ? 92 : words.length < 320 ? 76 : 55;
  const structureScore = Math.min(100, 32 + structureHits * 17);
  const evidenceScore = Math.min(100, (hasNumbers ? 58 : 22) + technicalTerms * 7 - vagueHits * 9);
  const depthScore = Math.min(100, 28 + technicalTerms * 11);
  const ownershipScore = Math.min(100, 34 + ownershipHits * 19);

  const rubric = [
    { label: "Structure", score: Math.round((structureScore + lengthScore) / 2), note: structureHits >= 3 ? "Clear narrative spine." : "Hard to follow — signpost problem, action, result." },
    { label: "Specific evidence", score: Math.round(Math.max(0, evidenceScore)), note: hasNumbers ? "Good — you quantified something." : "No numbers anywhere. Add one measurable outcome." },
    { label: "Technical depth", score: Math.round(depthScore), note: technicalTerms >= 4 ? "Concrete technical vocabulary." : "Stays at surface level; name the actual technology and decision." },
    { label: "Ownership", score: Math.round(ownershipScore), note: ownershipHits >= 2 ? "You said what *you* did." : "Mostly passive or 'we'. Say what you personally decided." },
  ];

  const score = Math.round(rubric.reduce((s, r) => s + r.score, 0) / rubric.length);

  const strengths: string[] = [];
  if (hasNumbers) strengths.push("You included a concrete number — that's what makes an answer memorable.");
  if (ownershipHits >= 2) strengths.push("You described your own decisions rather than hiding behind the team.");
  if (structureHits >= 3) strengths.push("The answer has a followable structure.");
  if (strengths.length === 0) strengths.push("You attempted a direct answer rather than deflecting.");

  const improvements: string[] = [];
  if (!hasNumbers) improvements.push("Add one measurable outcome — a latency, a user count, a percentage. Any number beats none.");
  if (words.length < 60) improvements.push(`At ${words.length} words this is too thin for a 2-minute answer. Add the specific situation and the result.`);
  if (words.length > 320) improvements.push(`At ${words.length} words you'll lose the room. Cut to the decision and the outcome.`);
  if (vagueHits > 0) improvements.push("Remove filler words like 'stuff', 'things', 'basically' — replace each with the specific noun.");
  if (ownershipHits < 2) improvements.push("Switch 'we' to 'I' wherever you personally made the call.");
  if (improvements.length === 0) improvements.push("Tighten the opening — lead with the outcome, then explain how you got there.");

  return {
    score,
    verdict:
      score >= 75
        ? "This would pass. Tighten it and it's genuinely strong."
        : score >= 55
          ? "Borderline. The substance is there but the delivery is leaking marks."
          : "This wouldn't clear the round yet — it's too vague to evaluate.",
    strengths: strengths.slice(0, 3),
    improvements: improvements.slice(0, 3),
    modelAnswer: `A strong answer to "${q.question.slice(0, 70)}…" opens with the outcome in one sentence, then gives the situation in two, the specific decision you made and why you rejected the alternative, and closes with a measurable result plus one thing you'd change. Aim for 120-160 words — roughly 90 seconds spoken.`,
    rubric,
    gradedBy: "heuristic",
  };
}

export async function gradeAnswer(
  profile: Profile,
  roleId: string,
  q: InterviewQuestion,
  answer: string,
): Promise<AnswerGrade> {
  const fallback = heuristicGrade(answer, q);
  if (!llmAvailable() || answer.trim().length < 15) return fallback;

  const role = resolveRole(profile, roleId);
  const result = await callLlm({
    system: GRADE_SYSTEM,
    user: [
      `ROLE BEING INTERVIEWED FOR: ${role?.title ?? roleId}`,
      `CANDIDATE CONTEXT: ${profile.education.degree} ${profile.education.branch}, graduating ${profile.education.gradYear}.`,
      `Known strengths: ${Object.values(profile.skills).filter((s) => s.level >= 55).slice(0, 6).map((s) => SKILL_BY_ID.get(s.skillId)?.name).join(", ") || "none recorded"}`,
      "",
      `QUESTION (${q.kind}, ${q.difficulty}): ${q.question}`,
      `A strong answer contains: ${q.lookingFor.join("; ")}`,
      "",
      "CANDIDATE'S ANSWER:",
      answer.slice(0, 3000),
      "",
      "Grade it. Return the JSON object only.",
    ].join("\n"),
    maxTokens: 1400,
    temperature: 0.35,
    json: true,
    timeoutMs: 40_000,
  });

  if (!result) return fallback;
  const parsed = parseJson<AnswerGrade>(result.text);
  if (!parsed || typeof parsed.score !== "number") return fallback;

  return {
    score: Math.max(0, Math.min(100, Math.round(parsed.score))),
    verdict: String(parsed.verdict ?? "").slice(0, 300) || fallback.verdict,
    strengths: (Array.isArray(parsed.strengths) ? parsed.strengths : []).slice(0, 3).map((x) => String(x).slice(0, 240)),
    improvements: (Array.isArray(parsed.improvements) ? parsed.improvements : []).slice(0, 3).map((x) => String(x).slice(0, 240)),
    modelAnswer: String(parsed.modelAnswer ?? "").slice(0, 1200) || fallback.modelAnswer,
    rubric: (Array.isArray(parsed.rubric) ? parsed.rubric : fallback.rubric).slice(0, 5).map((r) => ({
      label: String(r.label).slice(0, 40),
      score: Math.max(0, Math.min(100, Math.round(Number(r.score) || 0))),
      note: String(r.note ?? "").slice(0, 200),
    })),
    gradedBy: "llm",
  };
}
