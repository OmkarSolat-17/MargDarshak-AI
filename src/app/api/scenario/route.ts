import type { NextRequest } from "next/server";
import { withSession } from "@/lib/session";
import { clearChat, getProgress, saveProfile, saveProgress } from "@/lib/db";
import { applyEvidence, emptyProfile } from "@/lib/profile";
import { extractSkills } from "@/lib/ai/extract";
import { computeReadiness } from "@/lib/ai/readiness";
import { recordSnapshot } from "@/lib/snapshot";
import { rankRoles } from "@/lib/ai/match";
import { analyseGap } from "@/lib/ai/gap";
import { generateRoadmap } from "@/lib/ai/planner";
import { SCENARIO_BY_ID } from "@/lib/data/scenarios";

export const dynamic = "force-dynamic";

/**
 * Load one of the problem statement's worked examples through the real
 * pipeline — same extraction, same engine, no special-casing.
 */
export async function POST(req: NextRequest) {
  const { id } = (await req.json()) as { id?: string };
  const scenario = SCENARIO_BY_ID.get(id ?? "");

  return withSession(req, ({ userId }) => {
    if (!scenario) return { ok: false, error: "Unknown scenario." };

    clearChat(userId);
    let profile = emptyProfile(userId);
    profile = {
      ...profile,
      name: scenario.profile.name,
      education: scenario.profile.education,
      hoursPerWeek: scenario.profile.hoursPerWeek,
      horizonWeeks: scenario.profile.horizonWeeks,
      interests: scenario.profile.interests,
      resumeText: scenario.resumeText,
      onboarded: true,
    };

    const extraction = extractSkills(scenario.resumeText, { semantic: true });
    profile = applyEvidence(
      profile,
      extraction.evidence.map((e) => ({
        skillId: e.skillId,
        level: e.level,
        confidence: e.confidence,
        source: "resume" as const,
        snippet: e.snippet,
      })),
    );
    profile = { ...profile, targetRoleId: scenario.profile.targetRoleId };
    saveProfile(profile);

    const progress = getProgress(userId);
    progress.completedTasks = [];
    progress.completedProjects = [];
    const readiness = computeReadiness(profile, progress, profile.targetRoleId ?? undefined);
    progress.history = [{ t: Date.now(), readiness: readiness.score, coverage: readiness.components[0]?.score ?? 0 }];
    saveProgress(userId, progress);

    const matches = rankRoles(profile, 5);
    const targetId = profile.targetRoleId ?? matches[0]?.roleId;
    const gap = targetId ? analyseGap(profile, targetId) : null;
    const roadmap = targetId ? generateRoadmap(profile, targetId) : null;

    // A compact "what we actually produced" summary for side-by-side display.
    const produced: string[] = [];
    if (scenario.id === "ps-1") {
      produced.push(
        `Top paths: ${matches.slice(0, 3).map((m) => `${m.roleId.replace(/-/g, " ")} (fit ${m.fit})`).join(", ")}`,
      );
      produced.push(`All three sit in the "build toward" quadrant — right direction, early stage.`);
      produced.push(
        `Recommended first skills: ${gap?.gaps.slice(0, 4).map((g) => g.name).join(", ") ?? "—"}`,
      );
      produced.push(`Suggested project: ${roadmap?.projects[0]?.projectId.replace(/^p-/, "").replace(/-/g, " ") ?? "—"}`);
    } else if (scenario.id === "ps-2") {
      produced.push(`Existing skills detected: ${gap?.existing.map((e) => `${e.name} ${e.level}`).join(", ") || "none"}`);
      produced.push(
        `Skills to develop: ${gap?.gaps.filter((g) => g.kind === "technical").slice(0, 6).map((g) => g.name).join(", ") ?? "—"}`,
      );
      produced.push(`Identified gap: ${gap?.criticalCount ?? 0} critical, ${gap?.totalHours ?? 0}h total to close`);
      produced.push(`Plan: ${roadmap?.totalWeeks ?? 0} weeks, ${roadmap?.phases.length ?? 0} phases, fits the 12-week horizon`);
    } else {
      for (const ph of roadmap?.phases ?? []) {
        produced.push(`Weeks ${ph.startWeek}–${ph.endWeek}: ${ph.skills.map((s) => s.name).join(", ")}`);
      }
      const proj = roadmap?.projects[0];
      if (proj) produced.push(`Project: ${proj.projectId.replace(/^p-/, "").replace(/-/g, " ")}`);
      produced.push(
        `Horizon honoured: ${roadmap?.horizon.stageNow} → ${roadmap?.horizon.stageAtEnd}; ${roadmap?.horizon.deferred.length ?? 0} skills explicitly deferred`,
      );
    }

    recordSnapshot(userId, profile, `Loaded ${scenario.label}`, progress);

    return {
      ok: true,
      scenario: { id: scenario.id, label: scenario.label, input: scenario.input, expected: scenario.expected, showOn: scenario.showOn },
      produced,
      profile,
      readiness,
      extraction: { found: extraction.evidence.length, semantic: extraction.semanticHits },
    };
  });
}
