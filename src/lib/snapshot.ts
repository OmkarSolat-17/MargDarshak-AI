/**
 * Shared snapshot recording.
 *
 * Any route that can materially change a student's plan calls this, so the
 * "what changed" view works regardless of which action triggered the change —
 * finishing the assessment, shipping a project, moving the hours slider or
 * switching target role.
 */

import { getProgress, saveProgress } from "./db";
import { computeReadiness } from "./ai/readiness";
import { analyseGap } from "./ai/gap";
import { generateRoadmap } from "./ai/planner";
import { diffPlans, snapshotPlan, type PlanDiff } from "./ai/diff";
import type { Profile, ProgressState } from "./types";

const MAX_SNAPSHOTS = 12;

export function recordSnapshot(
  userId: string,
  profile: Profile,
  reason: string,
  progressIn?: ProgressState,
): { progress: ProgressState; diff: PlanDiff | null } {
  const progress = progressIn ?? getProgress(userId);
  const targetId = profile.targetRoleId;

  const readiness = computeReadiness(profile, progress, targetId ?? undefined);
  const gap = targetId ? analyseGap(profile, targetId) : null;
  const roadmap = targetId ? generateRoadmap(profile, targetId) : null;
  const verified = Object.values(profile.skills).filter((s) => s.verified).length;

  const snap = snapshotPlan(reason, roadmap, readiness, gap?.coverage ?? 0, verified);
  const prev = (progress.snapshots ?? []).at(-1) ?? null;

  progress.snapshots = [...(progress.snapshots ?? []), snap].slice(-MAX_SNAPSHOTS);

  const last = progress.history.at(-1);
  if (!last || Math.abs(last.readiness - readiness.score) >= 1 || Date.now() - last.t > 60_000) {
    progress.history = [
      ...progress.history,
      { t: Date.now(), readiness: readiness.score, coverage: gap?.coverage ?? 0 },
    ].slice(-80);
  }

  saveProgress(userId, progress);

  const diff = prev ? diffPlans(prev, snap) : null;
  return { progress, diff: diff && diff.changed ? diff : null };
}

export function latestDiff(progress: ProgressState): PlanDiff | null {
  const snaps = progress.snapshots ?? [];
  if (snaps.length < 2) return null;
  const d = diffPlans(snaps[snaps.length - 2], snaps[snaps.length - 1]);
  return d.changed ? d : null;
}
