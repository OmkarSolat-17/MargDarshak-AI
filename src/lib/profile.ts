/**
 * Profile construction and evidence fusion.
 *
 * A student's skill level is never a single number from a single place. We
 * merge up to four independent sources — self-report, resume text, GitHub, and
 * the adaptive assessment — using precision weighting, so the estimate moves
 * toward whichever source we trust most, and the UI can always show *why* a
 * number is what it is.
 */

import { randomUUID } from "node:crypto";
import { SKILL_BY_ID, SKILLS } from "./data/skills";
import { blendLevels, type Ability } from "./ai/irt";
import type { EvidenceSource, Profile, SkillState } from "./types";

/** How much each source is trusted, before per-item confidence. */
const SOURCE_TRUST: Record<EvidenceSource, number> = {
  quiz: 1.0,
  github: 0.62,
  resume: 0.5,
  project: 0.7,
  self: 0.42,
};

export function emptyProfile(id: string = randomUUID()): Profile {
  const now = Date.now();
  return {
    id,
    name: "",
    education: { degree: "B.Tech", branch: "Computer Science", gradYear: new Date().getFullYear() + 1 },
    hoursPerWeek: 10,
    horizonWeeks: 16,
    interests: [],
    targetRoleId: null,
    skills: {},
    createdAt: now,
    updatedAt: now,
    onboarded: false,
  };
}

export interface EvidenceInput {
  skillId: string;
  level: number;
  confidence: number;
  source: EvidenceSource;
  snippet?: string;
}

/**
 * Fuse a batch of evidence into the profile's skill map.
 * Precision-weighted average: w = trust(source) × confidence².
 */
export function applyEvidence(profile: Profile, inputs: EvidenceInput[]): Profile {
  const skills: Record<string, SkillState> = { ...profile.skills };

  // Group by skill so one call can't double count.
  const grouped = new Map<string, EvidenceInput[]>();
  for (const e of inputs) {
    if (!SKILL_BY_ID.has(e.skillId)) continue;
    grouped.set(e.skillId, [...(grouped.get(e.skillId) ?? []), e]);
  }

  for (const [skillId, batch] of grouped) {
    const existing = skills[skillId];
    const sources: SkillState["sources"] = { ...(existing?.sources ?? {}) };
    const evidence = [...(existing?.evidence ?? [])];

    let num = 0;
    let den = 0;

    // Existing estimate participates with its own confidence, unless the new
    // batch replaces that same source.
    const replacing = new Set(batch.map((b) => b.source));
    if (existing) {
      for (const [src, level] of Object.entries(existing.sources) as [EvidenceSource, number][]) {
        if (replacing.has(src)) continue;
        const w = SOURCE_TRUST[src] * Math.pow(existing.confidence || 0.4, 2);
        num += level * w;
        den += w;
      }
    }

    for (const e of batch) {
      sources[e.source] = Math.round(e.level);
      const w = SOURCE_TRUST[e.source] * Math.pow(Math.max(0.12, e.confidence), 2);
      num += e.level * w;
      den += w;
      if (e.snippet && evidence.length < 6 && !evidence.includes(e.snippet)) evidence.push(e.snippet);
    }

    const level = den > 0 ? Math.round(Math.max(0, Math.min(98, num / den))) : (existing?.level ?? 0);
    const distinctSources = Object.keys(sources).length;
    const confidence = Number(
      Math.min(
        0.9,
        Math.max(
          existing?.confidence ?? 0,
          0.2 + distinctSources * 0.14 + Math.max(...batch.map((b) => b.confidence)) * 0.35,
        ),
      ).toFixed(2),
    );

    skills[skillId] = {
      skillId,
      level,
      confidence,
      sources,
      evidence: evidence.slice(0, 6),
      verified: Boolean(existing?.verified) || sources.quiz !== undefined,
    };
  }

  return propagatePrereqCredit({ ...profile, skills, updatedAt: Date.now() });
}

/**
 * Apply assessment results. Quiz evidence is special: it doesn't just add a
 * source, it collapses the uncertainty on everything else.
 */
export function applyAssessment(profile: Profile, abilities: Record<string, Ability>): Profile {
  const skills: Record<string, SkillState> = { ...profile.skills };

  for (const [skillId, ability] of Object.entries(abilities)) {
    if (!SKILL_BY_ID.has(skillId) || ability.items === 0) continue;
    const existing = skills[skillId];
    const priorLevel = existing?.level ?? 50;
    const priorConf = existing?.confidence ?? 0.3;
    const blended = blendLevels(priorLevel, priorConf, ability);

    skills[skillId] = {
      skillId,
      level: blended.level,
      confidence: blended.confidence,
      sources: { ...(existing?.sources ?? {}), quiz: ability.level },
      evidence: [
        ...(existing?.evidence ?? []).filter((e) => !e.startsWith("Adaptive assessment")),
        `Adaptive assessment: ${ability.items} items, θ=${ability.theta.toFixed(2)} ±${ability.se.toFixed(2)}`,
      ].slice(0, 6),
      verified: true,
    };
  }

  return propagatePrereqCredit({ ...profile, skills, updatedAt: Date.now() });
}

/**
 * Self-report sliders. These seed the prior for the adaptive assessment, which
 * is exactly what they're good for — and nothing more.
 */
export function applySelfReport(profile: Profile, ratings: Record<string, number>): Profile {
  const inputs: EvidenceInput[] = Object.entries(ratings)
    .filter(([skillId]) => SKILL_BY_ID.has(skillId))
    .map(([skillId, level]) => ({
      skillId,
      level: Math.max(0, Math.min(95, level)),
      confidence: 0.32,
      source: "self" as const,
      snippet: "Self-reported during onboarding",
    }));
  return applyEvidence(profile, inputs);
}

/**
 * Implied prerequisite credit.
 *
 * If you can write React, you can necessarily write JavaScript, and you
 * necessarily have programming fundamentals. Without this, a student whose
 * resume says "HTML, CSS, JavaScript" was being told to learn *Programming
 * Fundamentals* from zero — 63 hours of a 78-hour budget spent re-learning
 * something they demonstrably already have. It made every downstream plan
 * wrong.
 *
 * So a skill's level sets a floor on each of its prerequisites, decayed per
 * hop (you know less of the foundation than the thing built on it, but not
 * nothing). Inferred floors are marked low-confidence and never overwrite
 * direct evidence — the assessment can still knock them down.
 */
const PREREQ_DECAY = 0.82;

export function propagatePrereqCredit(profile: Profile): Profile {
  const skills: Record<string, SkillState> = { ...profile.skills };

  // Deepest-first so credit cascades all the way down in one pass.
  const order = [...SKILLS].sort((a, b) => b.prereqs.length - a.prereqs.length);
  let changed = true;
  let guard = 0;

  while (changed && guard++ < 6) {
    changed = false;
    for (const skill of order) {
      const state = skills[skill.id];
      if (!state || state.level <= 0) continue;
      const floor = Math.round(state.level * PREREQ_DECAY);
      if (floor < 15) continue;

      for (const p of skill.prereqs) {
        if (!SKILL_BY_ID.has(p)) continue;
        const existing = skills[p];
        if (existing && existing.level >= floor) continue;
        // Never override something the student actually demonstrated.
        if (existing?.sources.quiz !== undefined) continue;

        skills[p] = {
          skillId: p,
          level: floor,
          confidence: Math.min(existing?.confidence ?? 0, 0.3) || 0.28,
          sources: { ...(existing?.sources ?? {}), self: existing?.sources.self ?? floor },
          evidence: [
            ...(existing?.evidence ?? []).filter((e) => !e.startsWith("Implied by")),
            `Implied by ${skill.name} (${state.level}/100) — prerequisite credit`,
          ].slice(0, 6),
          verified: Boolean(existing?.verified),
        };
        changed = true;
      }
    }
  }

  return { ...profile, skills };
}

/** Skills with any signal, strongest first. */
export function rankedSkills(profile: Profile): SkillState[] {
  return Object.values(profile.skills).sort((a, b) => b.level - a.level || b.confidence - a.confidence);
}

export function profileSummary(profile: Profile): string {
  const skills = rankedSkills(profile);
  const verified = skills.filter((s) => s.verified).length;
  return `${skills.length} skills tracked · ${verified} verified · ${profile.hoursPerWeek}h/week · ${profile.horizonWeeks}-week horizon`;
}
