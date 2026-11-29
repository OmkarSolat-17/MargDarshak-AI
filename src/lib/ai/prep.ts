/**
 * Interview preparation plan.
 *
 * Mission item 7 of the brief is "Prepare for Opportunities: access relevant
 * interview preparation resources and career guidance". The mock interview
 * covers the rehearsal half. This is the other half — a role-specific
 * preparation plan built from the student's own gaps rather than a generic
 * "top 50 questions" list.
 *
 * Deliberately deterministic: what an Indian hiring loop for a given role
 * actually tests is stable knowledge, and a student should be able to see
 * exactly why each item is on their list.
 */

import { resolveRole } from "../roleRegistry";
import { SKILL_BY_ID } from "../data/skills";
import { resourcesForSkill, type Resource } from "../data/resources";
import { analyseGap } from "./gap";
import type { Profile } from "../types";

export interface PrepTopic {
  id: string;
  label: string;
  why: string;
  /** 0-100 estimate of the student's current standing on this topic. */
  level: number;
  priority: "must" | "should" | "polish";
  resources: Resource[];
}

export interface PrepRound {
  name: string;
  what: string;
  /** How much of a typical loop for this role this round represents. */
  weight: number;
  topics: PrepTopic[];
  tips: string[];
}

export interface StarPrompt {
  id: string;
  theme: string;
  prompt: string;
  hint: string;
}

export interface PrepPlan {
  roleId: string;
  roleTitle: string;
  readinessPct: number;
  rounds: PrepRound[];
  starPrompts: StarPrompt[];
  checklist: { id: string; label: string; done: boolean }[];
  companyNotes: { kind: string; note: string }[];
}

const STAR_PROMPTS: StarPrompt[] = [
  { id: "star-conflict", theme: "Disagreement", prompt: "A time you disagreed with someone technical and how it resolved", hint: "State their reasoning fairly before yours. The ending should not be 'and I was right'." },
  { id: "star-failure", theme: "Failure", prompt: "Something you shipped that didn't work, and what you did next", hint: "Real consequences, your specific contribution, the concrete fix, the changed behaviour." },
  { id: "star-ownership", theme: "Ownership", prompt: "A time you fixed something nobody asked you to fix", hint: "Why you noticed it, what it would have cost, how you knew it was worth the time." },
  { id: "star-pressure", theme: "Deadline", prompt: "A time you had to cut scope to hit a date", hint: "What you cut and why that was the right thing to cut. Judgement, not heroics." },
  { id: "star-learning", theme: "Learning fast", prompt: "A time you had to get productive in an unfamiliar technology quickly", hint: "Your actual method, how long it took, how you knew you were ready." },
  { id: "star-teamwork", theme: "Helping", prompt: "A time you unblocked a teammate", hint: "The specific thing they were stuck on and what you did. Avoid sounding condescending." },
  { id: "star-feedback", theme: "Feedback", prompt: "Hard feedback you received and what changed afterwards", hint: "Pick real feedback. 'I work too hard' is a red flag, not an answer." },
  { id: "star-impact", theme: "Impact", prompt: "The piece of work you're proudest of, and the measurable result", hint: "Lead with the number. If you don't have one, pick different work." },
];

/** Which rounds a role's loop actually contains, and how heavily they weigh. */
function roundsFor(roleId: string, family: string): { name: string; what: string; weight: number; skills: string[]; tips: string[] }[] {
  const dsaHeavy = ["Software Engineering", "Artificial Intelligence", "Infrastructure"].includes(family);

  const base: { name: string; what: string; weight: number; skills: string[]; tips: string[] }[] = [];

  if (dsaHeavy) {
    base.push({
      name: "DSA / problem solving",
      what: "One or two coding problems, usually 45 minutes, often on a shared editor.",
      weight: 30,
      skills: ["dsa", "problem-solving", "programming-fundamentals"],
      tips: [
        "Work by pattern, not at random — two pointers, sliding window, binary search on answer, graphs, DP.",
        "Narrate your approach before you type. Silence reads as being stuck.",
        "State the complexity unprompted, then say whether you can do better.",
      ],
    });
  }

  base.push({
    name: "Core technical depth",
    what: "They probe whatever your resume claims, plus what the role needs daily.",
    weight: dsaHeavy ? 30 : 40,
    skills: [],
    tips: [
      "Every line on your resume is a question you've volunteered to answer.",
      "\"I don't know, but here's how I'd find out\" beats a confident wrong answer every time.",
    ],
  });

  if (["Software Engineering", "Infrastructure", "Artificial Intelligence"].includes(family)) {
    base.push({
      name: "System / solution design",
      what: "An open-ended design question. At entry level they want structure, not scale.",
      weight: 15,
      skills: ["system-design", "api-design", "database-design", "caching"],
      tips: [
        "Clarify requirements and scale before drawing anything. Unstated assumptions sink strong candidates.",
        "Name one trade-off and argue both sides. That's the whole test.",
      ],
    });
  }

  if (["Data", "Business", "Product", "Design"].includes(family)) {
    base.push({
      name: "Case / scenario round",
      what: "A realistic business situation you have to reason through out loud.",
      weight: 25,
      skills: ["data-analysis", "metrics-analytics", "business-acumen", "product-thinking", "critical-thinking"],
      tips: [
        "Structure first: say how you'll break the problem down, then do it.",
        "State your assumptions explicitly and mark which ones you'd check first.",
      ],
    });
  }

  base.push({
    name: "Behavioural / HR",
    what: "Rejects more entry-level candidates than the technical rounds do.",
    weight: 25,
    skills: ["communication", "collaboration", "ownership", "interviewing"],
    tips: [
      "Eight prepared stories cover almost every behavioural prompt you'll get.",
      "Ninety seconds per answer. Longer and you lose the room.",
      "Have two real questions ready for them. 'No questions' reads as no interest.",
    ],
  });

  return base;
}

export function buildPrepPlan(profile: Profile, roleId: string): PrepPlan | null {
  const role = resolveRole(profile, roleId);
  if (!role) return null;

  const gap = analyseGap(profile, roleId);
  const gapByskill = new Map(gap.gaps.map((g) => [g.skillId, g]));

  const rounds: PrepRound[] = roundsFor(roleId, role.family).map((r) => {
    // "Core technical depth" has no fixed skill list — use the role's own
    // highest-weight requirements, which is exactly what gets probed.
    const skillIds = r.skills.length
      ? r.skills
      : [...role.skills].sort((a, b) => b.weight - a.weight).slice(0, 5).map((s) => s.skillId);

    const topics: PrepTopic[] = skillIds
      .map((sid) => {
        const skill = SKILL_BY_ID.get(sid);
        if (!skill) return null;
        const level = profile.skills[sid]?.level ?? 0;
        const g = gapByskill.get(sid);
        const req = role.skills.find((s) => s.skillId === sid);
        const priority: PrepTopic["priority"] =
          (req?.weight ?? 0) >= 4 || g?.tier === "critical" ? "must" : level < 50 ? "should" : "polish";
        return {
          id: sid,
          label: skill.name,
          why: g
            ? `You're at ${level}/${g.target} — ${g.tier} gap, and this round tests it directly.`
            : level >= 60
              ? `You're at ${level}/100. Strong enough to lead with, so be ready to go deep.`
              : `You're at ${level}/100. Expect at least one question here.`,
          level,
          priority,
          resources: resourcesForSkill(sid, 2),
        };
      })
      .filter(Boolean) as PrepTopic[];

    topics.sort(
      (a, b) =>
        ({ must: 0, should: 1, polish: 2 })[a.priority] - ({ must: 0, should: 1, polish: 2 })[b.priority] ||
        a.level - b.level,
    );

    return { name: r.name, what: r.what, weight: r.weight, topics, tips: r.tips };
  });

  // Weighted readiness across the rounds that actually exist for this role.
  const totalWeight = rounds.reduce((s, r) => s + r.weight, 0) || 1;
  const readinessPct = Math.round(
    rounds.reduce((s, r) => {
      const avg = r.topics.length ? r.topics.reduce((t, x) => t + x.level, 0) / r.topics.length : 0;
      return s + (avg * r.weight) / totalWeight;
    }, 0),
  );

  const checklist = [
    { id: "chk-stories", label: "Write 8 STAR stories and rehearse each to 90 seconds", done: false },
    { id: "chk-resume", label: "Run Resume Lab and fix every high-risk claim", done: false },
    { id: "chk-project", label: "Be able to defend one shipped project for 10 minutes", done: false },
    { id: "chk-mock", label: "Complete at least 3 graded mock interviews", done: false },
    { id: "chk-questions", label: "Prepare 2 real questions to ask them", done: false },
    { id: "chk-pay", label: `Know your number: entry band for this role is ₹${role.salary.entry[0]}–${role.salary.entry[1]} LPA`, done: false },
  ];

  const companyNotes = [
    {
      kind: "Campus placements",
      note: "Aptitude and DSA screen first, then one or two technical rounds and HR. Volume is high and the bar is mechanical — clearing the screen matters more than being interesting.",
    },
    {
      kind: "Product startups",
      note: "Fewer rounds, far more depth on what you've actually built. A deployed project with real users is worth more than a certificate.",
    },
    {
      kind: "Service companies",
      note: "Process-heavy and predictable. Communication and consistency weigh more than depth; prepare the behavioural round properly.",
    },
    {
      kind: "Off-campus / referrals",
      note: `A referral survives gaps a cold application never will. ${role.hiresFrom[0] ? `For ${role.title}, look at ${role.hiresFrom.slice(0, 2).join(" and ")}.` : ""} Ask people one year ahead of you, not strangers.`,
    },
  ];

  return {
    roleId,
    roleTitle: role.title,
    readinessPct,
    rounds,
    starPrompts: STAR_PROMPTS,
    checklist,
    companyNotes,
  };
}
