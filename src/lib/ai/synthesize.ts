/**
 * Open-world career synthesis.
 *
 * Every career platform ships a fixed list of roles. A student who wants
 * "ML for climate tech", "quant developer", "robotics perception" or
 * "developer advocate" gets told, in effect, that their ambition isn't in the
 * dropdown.
 *
 * This is the part of MargDarshak where generative AI does something the
 * deterministic engine genuinely cannot: it reads a free-text career
 * aspiration and **synthesises a new node for the knowledge graph** — a role
 * with a weighted requirement vector drawn from our existing 145-skill
 * taxonomy, plus market context.
 *
 * Crucially, the LLM only *extends the graph*. Once the role exists, every
 * downstream number — fit, readiness, gap ranking, the topological roadmap,
 * set-cover project selection — is computed by the same deterministic engine
 * that handles the built-in roles. The AI proposes; the engine reasons.
 *
 * Without an API key we fall back to vector-space synthesis: embed the query,
 * blend the requirement vectors of the nearest known roles, and label it
 * clearly as an approximation.
 */

import { ROLES, type Role, type RoleSkillReq } from "../data/roles";
import { SKILLS, SKILL_BY_ID } from "../data/skills";
import { nearestRoles, nearestSkills } from "./embed";
import { callLlm, parseJson } from "./llm";

export interface SynthesizedRole extends Role {
  synthesized: true;
  source: "llm" | "vector-blend";
  query: string;
  /** Roles in the built-in taxonomy this was anchored to. */
  anchors: { roleId: string; title: string; similarity: number }[];
  note: string;
}

const SYSTEM = `You are a career taxonomy engineer. You convert a free-text career aspiration into a structured role definition for an Indian early-career context.

You MUST return a single JSON object and nothing else, with this exact shape:
{
  "title": "string, the canonical job title",
  "family": "one of: Software Engineering | Artificial Intelligence | Data | Infrastructure | Security | Mobile | Design | Product | Business | Research | Hardware",
  "summary": "one or two sentences, second person, concrete about what the job IS. No marketing language.",
  "dayInLife": ["5 short concrete tasks, each under 70 characters"],
  "altTitles": ["2-4 other titles this is posted under"],
  "hiresFrom": ["3-5 kinds of employer in India"],
  "entryBarrier": "low | medium | high",
  "demandIndex": 0-100 integer, hiring volume in India,
  "growth": integer, indicative YoY % growth in openings,
  "remoteFriendly": 0-100 integer,
  "salary": { "entry": [min,max], "mid": [min,max], "senior": [min,max] },   // INR lakhs per annum
  "interestTags": ["3-5 from: building, data, ai, visual, systems, security, business, people, research, creative, mobile, web, logic, startup, automation"],
  "skills": [ { "skillId": "must be from the ALLOWED SKILL IDS list", "weight": 1-5, "target": 40-85 } ]
}

Rules:
- skills MUST contain 10-16 entries and every skillId MUST appear verbatim in the ALLOWED SKILL IDS list. Never invent a skill id.
- weight 5 = a candidate is rejected without it; weight 1 = nice to have.
- target is the 0-100 proficiency an entry-level hiring bar expects.
- Salary figures are indicative India ranges in LPA for 2025-26. Be realistic, not aspirational.
- Be honest about entryBarrier and demandIndex. Niche roles have low demand; say so.`;

interface RawRole {
  title: string;
  family: string;
  summary: string;
  dayInLife: string[];
  altTitles: string[];
  hiresFrom: string[];
  entryBarrier: string;
  demandIndex: number;
  growth: number;
  remoteFriendly: number;
  salary: { entry: [number, number]; mid: [number, number]; senior: [number, number] };
  interestTags: string[];
  skills: { skillId: string; weight: number; target: number }[];
}

const VALID_INTERESTS = new Set([
  "building", "data", "ai", "visual", "systems", "security", "business",
  "people", "research", "creative", "mobile", "web", "logic", "startup", "automation",
]);

function slugify(s: string): string {
  return `custom-${s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48)}`;
}

function clampBand(b: unknown, fallback: [number, number]): [number, number] {
  if (!Array.isArray(b) || b.length !== 2) return fallback;
  const lo = Number(b[0]);
  const hi = Number(b[1]);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return fallback;
  return [Math.max(1, Math.min(120, lo)), Math.max(1, Math.min(200, hi))];
}

/**
 * Validate and repair whatever the model returned. We never trust generated
 * structure directly — a hallucinated skill id would silently poison every
 * downstream calculation.
 */
function sanitise(raw: RawRole, query: string, anchors: SynthesizedRole["anchors"]): SynthesizedRole | null {
  if (!raw?.title || !Array.isArray(raw.skills)) return null;

  const seen = new Set<string>();
  const skills: RoleSkillReq[] = [];
  for (const s of raw.skills) {
    const id = String(s?.skillId ?? "").trim();
    if (!SKILL_BY_ID.has(id) || seen.has(id)) continue;
    seen.add(id);
    skills.push({
      skillId: id,
      weight: Math.max(1, Math.min(5, Number(s.weight) || 3)),
      target: Math.max(30, Math.min(90, Number(s.target) || 60)),
    });
  }
  // Too few survivors means the model mostly hallucinated ids — don't ship it.
  if (skills.length < 6) return null;

  const tags = (raw.interestTags ?? []).map(String).filter((t) => VALID_INTERESTS.has(t));

  return {
    id: slugify(raw.title),
    title: raw.title.slice(0, 70),
    family: raw.family || "Software Engineering",
    summary: raw.summary?.slice(0, 400) || `A ${raw.title} role.`,
    dayInLife: (raw.dayInLife ?? []).slice(0, 6).map((d) => String(d).slice(0, 110)),
    skills: skills.slice(0, 18),
    salary: {
      entry: clampBand(raw.salary?.entry, [4, 10]),
      mid: clampBand(raw.salary?.mid, [10, 22]),
      senior: clampBand(raw.salary?.senior, [22, 45]),
    },
    demandIndex: Math.max(5, Math.min(100, Math.round(Number(raw.demandIndex) || 50))),
    growth: Math.max(-10, Math.min(80, Math.round(Number(raw.growth) || 10))),
    remoteFriendly: Math.max(0, Math.min(100, Math.round(Number(raw.remoteFriendly) || 60))),
    entryBarrier: (["low", "medium", "high"].includes(raw.entryBarrier) ? raw.entryBarrier : "medium") as Role["entryBarrier"],
    interestTags: tags.length ? tags : ["building"],
    altTitles: (raw.altTitles ?? []).slice(0, 5).map(String),
    hiresFrom: (raw.hiresFrom ?? []).slice(0, 6).map(String),
    workStyle: { building: 0.7, analysing: 0.6, people: 0.4, creative: 0.5, systems: 0.6 },
    synthesized: true,
    source: "llm",
    query,
    anchors,
    note: "Generated for your query from the 145-skill taxonomy. Every downstream number — fit, readiness, gaps, roadmap, projects — is computed by the same deterministic engine used for built-in roles.",
  };
}

/**
 * Deterministic fallback: blend the requirement vectors of the nearest known
 * roles, weighted by semantic similarity, then fold in any skills the query
 * mentions directly.
 */
function vectorBlend(query: string): SynthesizedRole | null {
  const near = nearestRoles(query, 3, 0.05);
  if (near.length === 0) return null;

  const weightSum = near.reduce((s, n) => s + n.score, 0) || 1;
  const acc = new Map<string, { weight: number; target: number }>();

  for (const n of near) {
    const role = ROLES.find((r) => r.id === n.roleId);
    if (!role) continue;
    const share = n.score / weightSum;
    for (const req of role.skills) {
      const prev = acc.get(req.skillId);
      acc.set(req.skillId, {
        weight: (prev?.weight ?? 0) + req.weight * share,
        target: Math.max(prev?.target ?? 0, req.target),
      });
    }
  }

  // Anything the query names explicitly gets promoted.
  for (const hit of nearestSkills(query, 6, 0.3)) {
    const prev = acc.get(hit.skillId);
    acc.set(hit.skillId, {
      weight: Math.min(5, (prev?.weight ?? 2) + 1.5),
      target: Math.max(prev?.target ?? 60, 65),
    });
  }

  const skills = Array.from(acc.entries())
    .map(([skillId, v]) => ({
      skillId,
      weight: Math.max(1, Math.min(5, Math.round(v.weight * 2) / 2)),
      target: v.target,
    }))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 16);

  if (skills.length < 6) return null;

  const anchorRoles = near.map((n) => ({
    roleId: n.roleId,
    title: ROLES.find((r) => r.id === n.roleId)?.title ?? n.roleId,
    similarity: Number((n.score * 100).toFixed(1)),
  }));
  const base = ROLES.find((r) => r.id === near[0].roleId)!;
  const title = query.trim().slice(0, 60).replace(/^\w/, (c) => c.toUpperCase());

  return {
    id: slugify(title),
    title,
    family: base.family,
    summary: `A blended profile for "${query}", assembled from the roles in our taxonomy it most resembles: ${anchorRoles.map((a) => a.title).join(", ")}.`,
    dayInLife: base.dayInLife,
    skills,
    salary: base.salary,
    demandIndex: Math.round(near.reduce((s, n) => s + (ROLES.find((r) => r.id === n.roleId)?.demandIndex ?? 50) * (n.score / weightSum), 0)),
    growth: base.growth,
    remoteFriendly: base.remoteFriendly,
    entryBarrier: base.entryBarrier,
    interestTags: Array.from(new Set(near.flatMap((n) => ROLES.find((r) => r.id === n.roleId)?.interestTags ?? []))).slice(0, 5),
    altTitles: anchorRoles.map((a) => a.title),
    hiresFrom: base.hiresFrom,
    workStyle: base.workStyle,
    synthesized: true,
    source: "vector-blend",
    query,
    anchors: anchorRoles,
    note: "Built without an AI key by blending the nearest roles in our own vector space. Add a key for a purpose-built profile — the engine's reasoning is identical either way.",
  };
}

export async function synthesizeRole(query: string): Promise<SynthesizedRole | null> {
  const clean = query.trim().slice(0, 300);
  if (clean.length < 3) return null;

  const anchors = nearestRoles(clean, 3, 0.05).map((n) => ({
    roleId: n.roleId,
    title: ROLES.find((r) => r.id === n.roleId)?.title ?? n.roleId,
    similarity: Number((n.score * 100).toFixed(1)),
  }));

  const allowed = SKILLS.map((s) => s.id).join(", ");
  const result = await callLlm({
    system: SYSTEM,
    user: [
      "ALLOWED SKILL IDS (use these verbatim, nothing else):",
      allowed,
      "",
      anchors.length
        ? `For reference, the closest roles already in our taxonomy are: ${anchors.map((a) => a.title).join(", ")}. The new role should be genuinely distinct from these, not a copy.`
        : "",
      "",
      `CAREER ASPIRATION: "${clean}"`,
      "",
      "Return the JSON object now.",
    ].join("\n"),
    maxTokens: 1800,
    temperature: 0.3,
    json: true,
    timeoutMs: 40_000,
  });

  if (result) {
    const raw = parseJson<RawRole>(result.text);
    if (raw) {
      const role = sanitise(raw, clean, anchors);
      if (role) return role;
    }
    console.warn("[margdarshak] role synthesis returned unusable JSON; falling back to vector blend");
  }

  return vectorBlend(clean);
}
