/**
 * Job-description fit analysis.
 *
 * Paste any real JD; get an honest verdict in seconds. This is the feature
 * that closes the loop between "here is your roadmap" and "here is the actual
 * job I'm looking at right now".
 *
 * Requirements are weighted by *where and how* they appear in the posting —
 * a skill under "Must have" or next to "required" outranks one buried in
 * "nice to have", and repetition raises weight. That's a crude but genuinely
 * useful model of how a hiring bar is written.
 */

import { SKILL_BY_ID } from "../data/skills";
import { ROLES } from "../data/roles";
import { extractSkills } from "./extract";
import { nearestRoles } from "./embed";
import { resourcesForSkill } from "../data/resources";
import type { Profile } from "../types";

export interface JdRequirement {
  skillId: string;
  name: string;
  category: string;
  weight: number;
  mustHave: boolean;
  current: number;
  verified: boolean;
  attainment: number;
  hoursToClose: number;
  snippet: string;
}

export interface JdFitReport {
  fitScore: number;
  verdict: string;
  recommendation: "apply-now" | "apply-with-prep" | "stretch" | "not-yet";
  requirements: JdRequirement[];
  matched: JdRequirement[];
  missing: JdRequirement[];
  mustHaveGaps: JdRequirement[];
  hoursToClose: number;
  weeksToClose: number;
  closestRole: { roleId: string; title: string; similarity: number } | null;
  talkingPoints: string[];
  quickWins: { skillId: string; name: string; hours: number; resource?: { title: string; url: string } }[];
  seniorityFlag: string | null;
  /** The level this posting is actually pitched at. */
  band: "junior" | "mid" | "senior";
  bandNote: string;
}

const MUST_CUES =
  /(must[- ]have|required|requirement|essential|mandatory|you (will )?(need|should) have|minimum qualification|we require|non[- ]negotiable)/i;
const NICE_CUES = /(nice[- ]to[- ]have|bonus|plus|preferred|good to have|desirable|added advantage|optional)/i;
const SENIORITY =
  /\b(\d+)\+?\s*(?:-\s*\d+\s*)?(?:years|yrs)\b[^.]{0,30}?(?:experience|exp)\b/i;

/**
 * Postings are not all pitched at the same bar, and scoring an internship
 * against a mid-level expectation is simply wrong. A "Data Analyst Intern,
 * 0-1 years" listing was coming back as 28% / "not yet" for a student who was
 * a reasonable candidate for exactly that job.
 */
const JUNIOR_CUES =
  /\b(intern(ship)?|trainee|fresher|graduate (programme|program|role)|campus hire|entry[- ]level|0\s*[-–to]+\s*1\s*years?|no prior experience)\b/i;
const SENIOR_CUES = /\b(senior|staff|principal|lead engineer|architect|head of)\b/i;

type Band = "junior" | "mid" | "senior";

function detectBand(text: string, years: number | null): Band {
  if (SENIOR_CUES.test(text) || (years !== null && years >= 4)) return "senior";
  if (JUNIOR_CUES.test(text) || (years !== null && years <= 1)) return "junior";
  return "mid";
}

/** Proficiency the posting's own level actually expects. */
const BAND_TARGETS: Record<Band, { must: number; nice: number }> = {
  junior: { must: 56, nice: 42 },
  mid: { must: 70, nice: 58 },
  senior: { must: 80, nice: 66 },
};

function splitBlocks(text: string): { text: string; must: boolean; nice: boolean }[] {
  let lines = text.split(/\n+/).filter((l) => l.trim());
  // A posting pasted without line breaks arrived as a single block, so the
  // first "Must have:" cue swallowed the nice-to-haves with it. Fall back to
  // sentence boundaries when the text has no useful structure.
  if (lines.length < 3) {
    lines = lines.flatMap((l) => l.split(/(?<=[.;:])\s+(?=[A-Z])/));
  }
  const blocks: { text: string; must: boolean; nice: boolean }[] = [];
  let must = false;
  let nice = false;
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    // A short line that matches a cue is a section header; it flips the mode.
    if (trimmed.length < 90) {
      if (MUST_CUES.test(trimmed)) { must = true; nice = false; }
      else if (NICE_CUES.test(trimmed)) { nice = true; must = false; }
    }
    blocks.push({
      text: trimmed,
      must: must || MUST_CUES.test(trimmed),
      nice: nice || NICE_CUES.test(trimmed),
    });
  }
  return blocks;
}

export function analyseJd(jdText: string, profile: Profile): JdFitReport {
  const blocks = splitBlocks(jdText);
  const seniorityMatch = jdText.match(SENIORITY);
  const years = seniorityMatch ? Number(seniorityMatch[1]) : null;
  const band = detectBand(jdText, years);
  const targets = BAND_TARGETS[band];

  // skillId -> accumulated weight
  const acc = new Map<string, { weight: number; must: boolean; onlyNice: boolean; snippet: string; level: number }>();

  for (const block of blocks) {
    const report = extractSkills(block.text, { semantic: block.text.length > 60 });
    const sectionWeight = block.must ? 1.6 : block.nice ? 0.55 : 1;
    for (const e of report.evidence) {
      const prev = acc.get(e.skillId);
      const w = sectionWeight * (0.6 + e.confidence);
      if (prev) {
        prev.weight += w;
        prev.must = prev.must || block.must;
        prev.onlyNice = prev.onlyNice && block.nice && !block.must;
        if (!prev.snippet && e.snippet) prev.snippet = e.snippet;
      } else {
        acc.set(e.skillId, {
          weight: w,
          must: block.must,
          onlyNice: block.nice && !block.must,
          snippet: e.snippet,
          level: e.level,
        });
      }
    }
  }

  // Normalise weights to the 1-5 scale the rest of the product speaks.
  const maxW = Math.max(1, ...Array.from(acc.values()).map((a) => a.weight));
  const requirements: JdRequirement[] = [];

  for (const [skillId, a] of acc) {
    const skill = SKILL_BY_ID.get(skillId);
    if (!skill) continue;
    const weight = Number((1 + (a.weight / maxW) * 4).toFixed(2));
    if (weight < 1.35 && !a.must) continue; // noise floor
    const state = profile.skills[skillId];
    const current = state?.level ?? 0;
    const target = a.must ? targets.must : targets.nice;
    const attainment = Math.min(1, current / target);
    const deficit = Math.max(0, target - current);
    const hours = Math.round(skill.hours * (deficit / 70) * (1 + Math.max(0, (target - 55) / 100)));

    requirements.push({
      skillId,
      name: skill.name,
      category: skill.category,
      weight,
      // A skill that only ever appeared under "nice to have" is never a
      // must-have, however often it is repeated there.
      mustHave: a.must || (weight >= 4.2 && !a.onlyNice),
      current,
      verified: Boolean(state?.verified),
      attainment: Number(attainment.toFixed(2)),
      hoursToClose: hours,
      snippet: a.snippet,
    });
  }

  requirements.sort((x, y) => y.weight - x.weight);

  const totalWeight = requirements.reduce((s, r) => s + r.weight, 0) || 1;
  const attained = requirements.reduce((s, r) => s + r.weight * r.attainment, 0);
  let fitScore = Math.round((attained / totalWeight) * 100);

  const mustHaveGaps = requirements.filter((r) => r.mustHave && r.attainment < 0.6);
  // Must-have gaps are what actually gets a resume binned.
  fitScore = Math.max(0, fitScore - mustHaveGaps.length * 5);

  const matched = requirements.filter((r) => r.attainment >= 0.75);
  const missing = requirements.filter((r) => r.attainment < 0.75);
  const hoursToClose = missing.reduce((s, r) => s + r.hoursToClose, 0);
  const weeksToClose = Math.max(1, Math.ceil(hoursToClose / Math.max(2, profile.hoursPerWeek)));

  const near = nearestRoles(jdText, 1, 0.08)[0];
  const closestRole = near
    ? {
        roleId: near.roleId,
        title: ROLES.find((r) => r.id === near.roleId)?.title ?? near.roleId,
        similarity: Number((near.score * 100).toFixed(1)),
      }
    : null;

  // Entry-level postings hire on potential, senior ones on depth, so the same
  // fit score should not produce the same verdict at both ends.
  const CUTS: Record<Band, { now: number; prep: number; stretch: number }> = {
    junior: { now: 62, prep: 45, stretch: 28 },
    mid: { now: 72, prep: 55, stretch: 38 },
    senior: { now: 78, prep: 62, stretch: 45 },
  };
  const cut = CUTS[band];

  let recommendation: JdFitReport["recommendation"];
  let verdict: string;
  if (fitScore >= cut.now && mustHaveGaps.length === 0) {
    recommendation = "apply-now";
    verdict = `Apply today. You clear ${matched.length} of ${requirements.length} stated requirements including every must-have. Waiting until you feel "ready" costs you the role.`;
  } else if (fitScore >= cut.prep && mustHaveGaps.length <= 1) {
    recommendation = "apply-with-prep";
    verdict = `Apply, but close ${mustHaveGaps.length ? `**${mustHaveGaps[0].name}**` : "your weakest requirement"} first — it's roughly ${mustHaveGaps[0]?.hoursToClose ?? missing[0]?.hoursToClose ?? 0} hours of work, and it's the line a screener will stop on.`;
  } else if (fitScore >= cut.stretch) {
    recommendation = "stretch";
    verdict = `This is a stretch. You're missing ${mustHaveGaps.length} must-have${mustHaveGaps.length === 1 ? "" : "s"} (~${hoursToClose}h, ${weeksToClose} weeks at your pace). Apply anyway if you can get a referral — referrals survive gaps that cold applications don't.`;
  } else {
    recommendation = "not-yet";
    verdict = `Not yet, and that's a planning answer rather than a no. The gap is ~${hoursToClose} hours. Either target a nearer role for now or commit ${weeksToClose} weeks to this one deliberately.`;
  }

  const seniorityFlag =
    years && years >= 3
      ? `The posting asks for ${years}+ years. As a student that's the biggest single filter here — a referral or a demonstrably equivalent portfolio is the only way through it, not a better resume.`
      : years && years >= 1
        ? `Asks for ${years}+ year${years === 1 ? "" : "s"} of experience. Internships, freelance work and shipped open-source contributions all count toward this in practice.`
        : null;

  const talkingPoints = matched
    .slice(0, 4)
    .map(
      (r) =>
        `**${r.name}** — you're at ${r.current}/100${r.verified ? " (assessment-verified)" : ""}. ${r.snippet ? `They wrote: "${r.snippet}"` : "Lead with a concrete outcome here."}`,
    );

  const quickWins = missing
    .filter((r) => r.hoursToClose > 0 && r.hoursToClose <= 25)
    .sort((a, b) => b.weight / Math.max(1, b.hoursToClose) - a.weight / Math.max(1, a.hoursToClose))
    .slice(0, 4)
    .map((r) => {
      const res = resourcesForSkill(r.skillId, 1)[0];
      return {
        skillId: r.skillId,
        name: r.name,
        hours: r.hoursToClose,
        resource: res ? { title: res.title, url: res.url } : undefined,
      };
    });

  return {
    fitScore: Math.max(0, Math.min(100, fitScore)),
    verdict,
    recommendation,
    requirements,
    matched,
    missing,
    mustHaveGaps,
    hoursToClose,
    weeksToClose,
    closestRole,
    talkingPoints,
    quickWins,
    seniorityFlag,
    band,
    bandNote:
      band === "junior"
        ? "Scored against an entry-level bar — this posting is pitched at interns or freshers, so the expected proficiency is lower than a mid-level role."
        : band === "senior"
          ? "Scored against a senior bar. These postings expect depth, not potential."
          : "Scored against a standard mid-level bar.",
  };
}
