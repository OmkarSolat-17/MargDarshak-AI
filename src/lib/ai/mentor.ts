/**
 * The AI mentor.
 *
 * Grounding first: we assemble a compact, factual block from the deterministic
 * engine (profile, readiness, matches, gaps, roadmap, this week's tasks) and
 * hand it to the LLM as the ONLY source of truth about this student.
 *
 * Without a key, the same grounding feeds an intent router: the question is
 * embedded and compared against intent prototypes in our own vector space,
 * then answered from real profile data. It is templated, but it is never
 * generic — every answer cites the student's actual numbers.
 */

import { SALARY_NOTE } from "../data/roles";
import { resolveRole } from "../roleRegistry";
import { SKILL_BY_ID } from "../data/skills";
import { PROJECT_BY_ID, PROJECTS } from "../data/projects";
import { resourcesForSkill } from "../data/resources";
import { analyseGap } from "./gap";
import { rankRoles, adjacentRoles } from "./match";
import { computeReadiness } from "./readiness";
import { generateRoadmap } from "./planner";
import { cosine, embed, nearestRoles, nearestSkills } from "./embed";
import { callLlm, llmAvailable, MENTOR_SYSTEM } from "./llm";
import type { Profile, ProgressState } from "../types";

export interface MentorContext {
  profile: Profile;
  progress: ProgressState;
}

export interface MentorReply {
  text: string;
  mode: "llm" | "grounded-engine";
  provider?: string;
  intent: string;
  citations: string[];
  latencyMs: number;
}

// ------------------------------------------------------------------ grounding

export function buildGrounding(ctx: MentorContext): { text: string; citations: string[] } {
  const { profile, progress } = ctx;
  const readiness = computeReadiness(profile, progress);
  const matches = rankRoles(profile, 5);
  const targetId = profile.targetRoleId ?? matches[0]?.roleId;
  const role = targetId ? resolveRole(profile, targetId) : undefined;
  const gap = targetId ? analyseGap(profile, targetId) : null;
  const roadmap = targetId ? generateRoadmap(profile, targetId) : null;

  const lines: string[] = [];
  const citations: string[] = [];

  lines.push("=== STUDENT PROFILE ===");
  lines.push(`Name: ${profile.name || "unknown"}`);
  lines.push(
    `Education: ${profile.education.degree} ${profile.education.branch}, graduating ${profile.education.gradYear}${profile.education.cgpa ? `, CGPA ${profile.education.cgpa}` : ""}`,
  );
  lines.push(`Weekly study capacity: ${profile.hoursPerWeek} hours. Planning horizon: ${profile.horizonWeeks} weeks.`);
  lines.push(`Stated interests: ${profile.interests.join(", ") || "none selected"}`);

  const skills = Object.values(profile.skills).sort((a, b) => b.level - a.level);
  const verified = skills.filter((s) => s.verified);
  lines.push("");
  lines.push("=== SKILL STATE (level 0-100; V = assessment-verified) ===");
  lines.push(
    skills
      .slice(0, 28)
      .map((s) => `${SKILL_BY_ID.get(s.skillId)?.name ?? s.skillId}: ${s.level}${s.verified ? "V" : ""}`)
      .join(" | ") || "no skills recorded",
  );
  lines.push(`Verified skills: ${verified.length} of ${skills.length}.`);

  lines.push("");
  lines.push("=== CAREER READINESS ===");
  lines.push(`Score: ${readiness.score}/100 (${readiness.band}).`);
  for (const c of readiness.components) {
    lines.push(`- ${c.label}: ${c.score}/100 (weight ${Math.round(c.weight * 100)}%) — ${c.detail}`);
  }
  lines.push(`Engine's next-best-action: ${readiness.nextBestAction}`);
  citations.push(`Readiness ${readiness.score}/100`);

  lines.push("");
  lines.push("=== TOP ROLE MATCHES ===");
  for (const m of matches) {
    const r = resolveRole(profile, m.roleId);
    lines.push(
      `- ${r?.title}: ${m.score}% match, coverage ${m.coverage}%, ~${m.hoursToReady}h (${m.weeksToReady} weeks) to ready. Entry pay ${r?.salary.entry[0]}-${r?.salary.entry[1]} LPA. Demand index ${r?.demandIndex}/100.`,
    );
  }
  if (matches[0]) citations.push(`Top match: ${resolveRole(profile, matches[0].roleId)?.title} ${matches[0].score}%`);

  if (role && gap) {
    lines.push("");
    lines.push(`=== GAP ANALYSIS vs ${role.title} ===`);
    lines.push(`Coverage ${gap.coverage}%. ${gap.criticalCount} critical gaps. ${gap.totalHours} total hours to close.`);
    lines.push("Top gaps by return-on-hours:");
    for (const g of gap.gaps.slice(0, 8)) {
      lines.push(
        `- ${g.name} (${g.tier}): ${g.current} -> ${g.target}, ${g.hours}h, priority ${g.priority}. ${g.why}`,
      );
    }
    if (gap.transferable.length) {
      lines.push(`Transferable strengths: ${gap.transferable.map((t) => `${t.name} (${t.level})`).join(", ")}`);
    }
    citations.push(`${gap.criticalCount} critical gaps vs ${role.title}`);
  }

  if (roadmap) {
    lines.push("");
    lines.push("=== ACTIVE ROADMAP ===");
    lines.push(`${roadmap.totalWeeks} weeks, ~${roadmap.totalHours} hours at ${roadmap.hoursPerWeek} h/week.`);
    for (const ph of roadmap.phases) {
      lines.push(
        `Phase ${ph.index + 1} "${ph.title}" (weeks ${ph.startWeek}-${ph.endWeek}): ${ph.skills.map((s) => s.name).join(", ")}`,
      );
    }
    lines.push(
      `Projects: ${roadmap.projects.map((p) => `${PROJECT_BY_ID.get(p.projectId)?.title} (${p.hours}h, covers ${p.coverageShare}% of gap mass)`).join("; ") || "none"}`,
    );
    const currentWeek = Math.min(roadmap.weeks.length, Math.floor(progress.completedTasks.length / 3) + 1);
    const week = roadmap.weeks.find((w) => w.week === currentWeek) ?? roadmap.weeks[0];
    if (week) {
      lines.push(`This week (week ${week.week}): ${week.tasks.map((t) => `${t.label} [${t.hours}h]`).join(" ; ")}`);
    }
    citations.push(`${roadmap.totalWeeks}-week roadmap`);
  }

  lines.push("");
  lines.push("=== PROGRESS ===");
  lines.push(
    `Completed tasks: ${progress.completedTasks.length}. Completed projects: ${progress.completedProjects.length}.`,
  );
  lines.push(`Salary data note: ${SALARY_NOTE}`);

  return { text: lines.join("\n"), citations };
}

// --------------------------------------------------------------- intent router

const INTENTS: { id: string; prototypes: string[]; keywords: RegExp }[] = [
  {
    id: "what_next",
    prototypes: [
      "what should I do next",
      "what do I work on today this week",
      "where do I start from here",
      "give me my next step",
    ],
    keywords: /\b(next|today|this week|start(ing)? (with|from)|first step|where do i begin|right now)\b/i,
  },
  {
    id: "gap",
    prototypes: [
      "what skills am I missing",
      "what is my skill gap for this role",
      "what do I need to learn",
      "what am I weak at",
    ],
    keywords: /\b(gap|missing|lack|weak|need to learn|gaps|short of|behind on)\b/i,
  },
  {
    id: "role_fit",
    prototypes: [
      "which career is right for me",
      "am I a good fit for this role",
      "what job should I target",
      "which role suits my profile",
    ],
    keywords: /\b(fit|suit|which role|which career|what job|should i become|right for me|career option)\b/i,
  },
  {
    id: "timeline",
    prototypes: [
      "how long will it take me to be ready",
      "can I get placed in six months",
      "when will I be job ready",
      "is there enough time before placements",
    ],
    keywords: /\b(how long|how many (weeks|months)|by when|timeline|time to|ready by|placement season|enough time)\b/i,
  },
  {
    id: "project",
    prototypes: [
      "what project should I build",
      "give me a portfolio project idea",
      "what should I put in my portfolio",
      "which project will impress recruiters",
    ],
    keywords: /\b(project|portfolio|build something|what to make|side project)\b/i,
  },
  {
    id: "resources",
    prototypes: [
      "where can I learn this",
      "what course should I take",
      "recommend resources or books",
      "best tutorial for this skill",
    ],
    keywords: /\b(learn|course|resource|tutorial|book|where (can|do) i|material|roadmap for)\b/i,
  },
  {
    id: "interview",
    prototypes: [
      "how do I prepare for interviews",
      "what do interviewers ask",
      "how to crack the technical round",
      "mock interview preparation",
    ],
    keywords: /\b(interview|round|hr round|technical round|crack|dsa prep|mock)\b/i,
  },
  {
    id: "salary",
    prototypes: [
      "how much will I earn",
      "what is the salary for this role",
      "expected package ctc",
      "pay range for freshers",
    ],
    keywords: /\b(salary|ctc|package|lpa|pay|earn|stipend|compensation)\b/i,
  },
  {
    id: "resume",
    prototypes: [
      "how do I improve my resume",
      "what should I put on my cv",
      "is my resume good enough",
      "resume review",
    ],
    keywords: /\b(resume|cv|linkedin|profile review|ats)\b/i,
  },
  {
    id: "explain_score",
    prototypes: [
      "why is my readiness score so low",
      "explain my score",
      "how is this calculated",
      "why did you recommend this",
    ],
    keywords: /\b(why|how (is|did) (this|my|you)|explain|calculated|score mean)\b/i,
  },
  {
    id: "doubt",
    prototypes: [
      "I feel behind everyone else",
      "am I too late to start",
      "I am from a tier 3 college",
      "I am losing motivation",
    ],
    keywords: /\b(too late|behind|demotivat|motivat|tier ?[23]|no internship|rejected|stuck|anxious|scared|giving up)\b/i,
  },
  {
    id: "switch",
    prototypes: [
      "should I switch to a different field",
      "is it worth pivoting to another role",
      "I want to change my target role",
      "compare two careers",
    ],
    keywords: /\b(switch|pivot|change (my )?(role|field|track)|instead of|versus|vs\.?|compare)\b/i,
  },
];

const INTENT_VECTORS = INTENTS.map((i) => ({
  id: i.id,
  vecs: i.prototypes.map((p) => embed(p)),
  keywords: i.keywords,
}));

export function classifyIntent(question: string): { intent: string; score: number } {
  const v = embed(question);
  let best = { intent: "what_next", score: 0 };
  for (const iv of INTENT_VECTORS) {
    let semantic = 0;
    for (const pv of iv.vecs) semantic = Math.max(semantic, cosine(v, pv));
    const keywordBoost = iv.keywords.test(question) ? 0.3 : 0;
    const score = semantic + keywordBoost;
    if (score > best.score) best = { intent: iv.id, score: Number(score.toFixed(3)) };
  }
  return best;
}

// -------------------------------------------------------- deterministic answers

function pct(n: number) {
  return `${Math.round(n)}%`;
}

function answerFromEngine(question: string, ctx: MentorContext, intent: string): string {
  const { profile, progress } = ctx;
  const readiness = computeReadiness(profile, progress);
  const matches = rankRoles(profile, 5);
  const targetId = profile.targetRoleId ?? matches[0]?.roleId;
  const role = targetId ? resolveRole(profile, targetId) : undefined;
  const gap = targetId ? analyseGap(profile, targetId) : null;
  const first = profile.name?.split(" ")[0] || "";

  switch (intent) {
    case "what_next": {
      if (!gap || !role) return "Pick a target role first — I can't sequence anything without a destination. Head to **Careers** and set one.";
      const roadmap = generateRoadmap(profile, targetId!);
      const week = roadmap.weeks[Math.min(roadmap.weeks.length - 1, Math.floor(progress.completedTasks.length / 3))];
      // Lead with what the plan actually schedules now, not the raw top gap —
      // the top gap may still be sitting behind a prerequisite.
      const focusId = week?.focusSkillIds[0] ?? gap.gaps[0]?.skillId;
      const focus = gap.gaps.find((g) => g.skillId === focusId) ?? gap.gaps[0];
      const top = gap.gaps[0];
      const res = focus ? resourcesForSkill(focus.skillId, 1)[0] : undefined;
      const blockedNote =
        top && focus && top.skillId !== focus.skillId
          ? `Your single highest-value gap is actually **${top.name}** (priority ${top.priority}), but it's sequenced after ${focus.name} — the plan won't let you start it until the prerequisite is in place.`
          : "";
      return [
        `**Do this next: ${focus?.name ?? "ship something"}.**`,
        focus
          ? `${focus.hours}h to go from ${focus.current} to ${focus.target}. ${focus.why}`
          : "",
        res ? `Start here: [${res.title}](${res.url}) — ${res.provider}, ${res.hours}h.` : "",
        blockedNote,
        week
          ? `**This week (${week.hours}h):**\n${week.tasks.map((t) => `- ${t.label} _(${t.hours}h)_`).join("\n")}`
          : "",
        `The engine's single highest-leverage move for you overall: ${readiness.nextBestAction}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    case "gap": {
      if (!gap || !role) return "Set a target role and I'll give you the exact gap list with hours attached.";
      const crit = gap.gaps.filter((g) => g.tier === "critical").slice(0, 5);
      const body = crit.length ? crit : gap.gaps.slice(0, 5);
      return [
        `Against **${role.title}** you cover **${gap.coverage}%** of the weighted requirement vector, with **${gap.criticalCount} critical gaps** and about **${gap.totalHours} hours** of work to close everything.`,
        `**What's actually blocking you:**`,
        body
          .map(
            (g, i) =>
              `${i + 1}. **${g.name}** — ${g.current} → ${g.target} (${g.hours}h)${g.blockedBy.length ? `, blocked by ${g.blockedBy.map((b) => SKILL_BY_ID.get(b)?.name).join(", ")}` : ""}. ${g.why}`,
          )
          .join("\n"),
        gap.transferable.length
          ? `**Don't undersell:** ${gap.transferable.slice(0, 3).map((t) => `${t.name} (${t.level}/100)`).join(", ")}. ${gap.transferable[0].note}`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    case "role_fit": {
      const hinted = nearestRoles(question, 1, 0.2)[0];
      const focus = hinted ? matches.find((m) => m.roleId === hinted.roleId) ?? matches[0] : matches[0];
      const fRole = resolveRole(profile, focus.roleId);
      return [
        `**${fRole?.title} — ${focus.score}% match** (skill fit ${focus.components[0].score}, interest fit ${focus.components[1].score}, market reality ${focus.components[2].score}).`,
        focus.rationale,
        focus.strengths.length
          ? `**Already clearing the bar:** ${focus.strengths.map((s) => `${s.name} (${s.level}/${s.target})`).join(", ")}.`
          : "",
        focus.blockers.length
          ? `**Standing in the way:** ${focus.blockers.slice(0, 3).map((s) => `${s.name} (${s.level}/${s.target})`).join(", ")}.`
          : "",
        `Your other live options: ${matches
          .filter((m) => m.roleId !== focus.roleId)
          .slice(0, 3)
          .map((m) => `${resolveRole(profile, m.roleId)?.title} (${m.score}%)`)
          .join(", ")}.`,
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    case "timeline": {
      const m = matches.find((x) => x.roleId === targetId) ?? matches[0];
      const r = resolveRole(profile, m.roleId);
      const atDouble = Math.ceil(m.hoursToReady / Math.max(4, profile.hoursPerWeek * 1.6));
      return [
        `At **${profile.hoursPerWeek} h/week**, ${r?.title} is about **${m.weeksToReady} weeks** (~${m.hoursToReady} focused hours) away. That's the engine's estimate from your current levels, not a motivational number.`,
        `If you can push to ${Math.round(profile.hoursPerWeek * 1.6)} h/week, it compresses to roughly **${atDouble} weeks**. Hours matter more than intensity — three consistent weeks beat one heroic one.`,
        `Caveat worth internalising: the last 20 points of any skill cost more than the first 50. The estimate already accounts for that, which is why it looks longer than most roadmaps you'll see online.`,
      ].join("\n\n");
    }

    case "project": {
      if (!gap) return "Set a target role and I'll pick projects that cover the most gap per hour.";
      const roadmap = generateRoadmap(profile, targetId!);
      if (!roadmap.projects.length) {
        const fallback = PROJECTS.filter((p) => p.roles.includes(targetId!)).slice(0, 2);
        return fallback
          .map((p) => `**${p.title}** (~${p.hours}h) — ${p.summary}`)
          .join("\n\n") || "No project match yet — add more skills to your profile first.";
      }
      return [
        `These were selected by set-cover against your gap list, so together they exercise the maximum share of what you're missing:`,
        roadmap.projects
          .map((p) => {
            const proj = PROJECT_BY_ID.get(p.projectId)!;
            return `**${proj.title}** — ~${proj.hours}h, phase ${p.phaseIndex + 1}. Covers ${p.coverageShare}% of your remaining gap mass (${p.coveredSkills.map((s) => SKILL_BY_ID.get(s)?.name).filter(Boolean).slice(0, 5).join(", ")}).\n_${proj.summary}_\nFirst deliverable: ${proj.deliverables[0]}`;
          })
          .join("\n\n"),
        `Build them in order. A finished, deployed, documented project beats three half-built repos — recruiters open exactly one.`,
      ].join("\n\n");
    }

    case "resources": {
      const asked = nearestSkills(question, 3, 0.2);
      const targets = asked.length ? asked.map((a) => a.skillId) : gap?.gaps.slice(0, 2).map((g) => g.skillId) ?? [];
      if (!targets.length) return "Tell me which skill, or set a target role and I'll pick for you.";
      return targets
        .map((sid) => {
          const skill = SKILL_BY_ID.get(sid);
          const res = resourcesForSkill(sid, 3);
          const g = gap?.gaps.find((x) => x.skillId === sid);
          return [
            `**${skill?.name}**${g ? ` — you're at ${g.current}/100, target ${g.target} (${g.hours}h)` : ""}`,
            res.map((r) => `- [${r.title}](${r.url}) · ${r.provider} · ${r.hours}h · ${r.free ? "free" : "paid"}`).join("\n"),
          ].join("\n");
        })
        .join("\n\n");
    }

    case "interview": {
      const dsa = profile.skills["dsa"]?.level ?? 0;
      const sys = profile.skills["system-design"]?.level ?? 0;
      const comm = profile.skills["communication"]?.level ?? 0;
      return [
        `Your interview-readiness sub-score is **${readiness.components.find((c) => c.key === "interview")?.score}/100** — DSA ${dsa}, system design ${sys}, communication ${comm}.`,
        dsa < 55
          ? `**DSA is your bottleneck.** Don't grind randomly: work by pattern (two pointers, sliding window, binary search on answer, graphs, DP) and keep a written journal of each pattern. 150 problems by pattern beats 400 at random.`
          : `**DSA is in reasonable shape.** Shift the marginal hour to system design and to saying your reasoning out loud.`,
        comm < 60
          ? `**Record yourself.** Most rejections at your level are delivery, not knowledge — rambling, no structure, no outcome stated. Build 8 STAR stories and rehearse them to 90 seconds each.`
          : `**Keep rehearsing out loud.** Your written reasoning is ahead of your spoken reasoning for now.`,
        `${role ? `For ${role.title} specifically, expect: ${role.dayInLife.slice(0, 3).join("; ")} — interviewers probe the real job.` : ""}`,
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    case "salary": {
      const m = matches.find((x) => x.roleId === targetId) ?? matches[0];
      const r = resolveRole(profile, m.roleId)!;
      return [
        `**${r.title}** entry band: **₹${r.salary.entry[0]}–${r.salary.entry[1]} LPA**, mid ₹${r.salary.mid[0]}–${r.salary.mid[1]} LPA, senior ₹${r.salary.senior[0]}–${r.salary.senior[1]} LPA.`,
        `Demand index ${r.demandIndex}/100, openings growing ~${r.growth}% YoY, remote-friendliness ${r.remoteFriendly}/100. Typical employers: ${r.hiresFrom.join(", ")}.`,
        `Honest framing: at ${pct(m.coverage)} coverage you're currently arguing for the bottom of the entry band. The top of that band goes to candidates with shipped, deployed work — which is exactly what the project phase of your roadmap is for.`,
        `_${SALARY_NOTE}_`,
      ].join("\n\n");
    }

    case "resume": {
      const strong = Object.values(profile.skills)
        .filter((s) => s.verified && s.level >= 60)
        .sort((a, b) => b.level - a.level)
        .slice(0, 5)
        .map((s) => SKILL_BY_ID.get(s.skillId)?.name)
        .filter(Boolean);
      return [
        `**Lead with evidence, not adjectives.** ${strong.length ? `Your assessment-verified strengths are ${strong.join(", ")} — those are the ones you can defend under questioning, so they go at the top.` : `Nothing in your profile is assessment-verified yet. Run the adaptive assessment first — claiming skills you can't defend is the fastest way to lose a round.`}`,
        `**Three fixes that matter more than formatting:**\n1. Every bullet needs an outcome. "Built a REST API" is a task; "Built a REST API serving 2k req/day, cut p95 from 800ms to 120ms" is a result.\n2. Cut anything you can't be interrogated on for five minutes. A removed line never costs you a round.\n3. One page, GitHub link that works, projects above coursework.`,
        gap?.gaps[0]
          ? `**Keyword reality:** screens for ${role?.title} filter on ${gap.gaps.slice(0, 3).map((g) => g.name).join(", ")}. You currently can't honestly claim ${gap.gaps[0].name} — that's a roadmap problem, not a resume problem.`
          : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    }

    case "explain_score": {
      return [
        `Your readiness is **${readiness.score}/100 (${readiness.band})**. It isn't a vibe — it's a weighted sum you can audit:`,
        readiness.components
          .map((c) => `- **${c.label}** ${c.score}/100 × ${Math.round(c.weight * 100)}% — ${c.detail}`)
          .join("\n"),
        `The component with the most weighted headroom is what the app keeps nudging you toward: ${readiness.nextBestAction}`,
      ].join("\n\n");
    }

    case "doubt": {
      const m = matches[0];
      return [
        `${first ? `${first}, ` : ""}here's the unsentimental read: you're at **${readiness.score}/100** readiness and **${m.weeksToReady} weeks** from your strongest match at your current hours. That is a number, not a verdict, and it moves every week you work.`,
        `What actually predicts outcomes at your stage isn't your college tier or your start date — it's whether a stranger can verify your work in ninety seconds. You currently have **${progress.completedProjects.length} shipped project${progress.completedProjects.length === 1 ? "" : "s"}**. That's the lever.`,
        `Do the smallest useful thing today: ${readiness.nextBestAction}`,
      ].join("\n\n");
    }

    case "switch": {
      const hinted = nearestRoles(question, 2, 0.16);
      const other = hinted.find((h) => h.roleId !== targetId);
      if (!other || !targetId) {
        const adj = adjacentRoles(targetId ?? matches[0].roleId, 3);
        return [
          `Nearest alternatives to your current target, by shared skill DNA:`,
          adj
            .map((a) => {
              const r = resolveRole(profile, a.roleId)!;
              const mm = matches.find((x) => x.roleId === a.roleId);
              return `- **${r.title}** — ${a.overlap}% skill overlap, ${mm ? `${mm.score}% match, ~${mm.weeksToReady} weeks` : "run a match to see fit"}. Entry ₹${r.salary.entry[0]}–${r.salary.entry[1]} LPA.`;
            })
            .join("\n"),
          `A pivot is cheap when overlap is high. Below ~45% overlap you're effectively restarting.`,
        ].join("\n\n");
      }
      const a = analyseGap(profile, targetId);
      const b = analyseGap(profile, other.roleId);
      const roleB = resolveRole(profile, other.roleId)!;
      return [
        `**${role?.title}: ${a.totalHours}h to ready. ${roleB.title}: ${b.totalHours}h.**`,
        a.totalHours <= b.totalHours
          ? `Staying on ${role?.title} is ${b.totalHours - a.totalHours}h cheaper. Switch only if the work itself appeals more — not because the grass looks shorter.`
          : `${roleB.title} is ${a.totalHours - b.totalHours}h cheaper from where you stand. That's a real argument, if the day-to-day appeals: ${roleB.dayInLife.slice(0, 2).join("; ")}.`,
        `Shared ground: ${b.gaps
          .filter((g) => a.gaps.some((x) => x.skillId === g.skillId))
          .slice(0, 5)
          .map((g) => g.name)
          .join(", ") || "very little — these are genuinely different tracks"}.`,
      ].join("\n\n");
    }

    default:
      return [
        `I work from your actual profile, so let me anchor on it: readiness **${readiness.score}/100**, top match **${resolveRole(profile, matches[0].roleId)?.title} (${matches[0].score}%)**, ~${matches[0].weeksToReady} weeks out.`,
        `Ask me things like "what should I do this week", "what's blocking me", "which project should I build", "how long until I'm interview ready", or "should I switch to data analytics".`,
      ].join("\n\n");
  }
}

// ------------------------------------------------------------------- entrypoint

export async function askMentor(
  question: string,
  ctx: MentorContext,
  history: { role: "user" | "assistant"; content: string }[] = [],
): Promise<MentorReply> {
  const started = Date.now();
  const { intent } = classifyIntent(question);
  const grounding = buildGrounding(ctx);
  const deterministic = answerFromEngine(question, ctx, intent);

  if (!llmAvailable()) {
    return {
      text: deterministic,
      mode: "grounded-engine",
      intent,
      citations: grounding.citations,
      latencyMs: Date.now() - started,
    };
  }

  const convo = history
    .slice(-6)
    .map((m) => `${m.role === "user" ? "Student" : "Mentor"}: ${m.content}`)
    .join("\n");

  const result = await callLlm({
    system: MENTOR_SYSTEM,
    user: [
      "=== GROUNDING (the only source of truth about this student) ===",
      grounding.text,
      "",
      "=== ENGINE DRAFT ANSWER (deterministic; facts here are verified) ===",
      deterministic,
      "",
      convo ? `=== RECENT CONVERSATION ===\n${convo}\n` : "",
      "=== STUDENT'S QUESTION ===",
      question,
      "",
      "Rewrite and improve the draft into a direct, specific reply. Keep every number exactly as given. Do not add facts that aren't in the grounding.",
    ].join("\n"),
    maxTokens: 700,
    temperature: 0.45,
  });

  if (!result) {
    return {
      text: deterministic,
      mode: "grounded-engine",
      intent,
      citations: grounding.citations,
      latencyMs: Date.now() - started,
    };
  }

  return {
    text: result.text,
    mode: "llm",
    provider: `${result.provider}:${result.model}`,
    intent,
    citations: grounding.citations,
    latencyMs: Date.now() - started,
  };
}
