"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type {
  Profile,
  ProgressState,
  ReadinessBreakdown,
  RoleMatch,
  Roadmap,
} from "@/lib/types";
import type { GapAnalysis } from "@/lib/ai/gap";
import type { PlanDiff } from "@/lib/ai/diff";

export interface AppState {
  profile: Profile;
  progress: ProgressState;
  readiness: ReadinessBreakdown;
  matches: RoleMatch[];
  targetRoleId: string | null;
  gap: GapAnalysis | null;
  roadmap: Roadmap | null;
  adjacent: { roleId: string; overlap: number }[];
  diff: PlanDiff | null;
  projection: { week: number; projected: number }[];
  engine: { llm: boolean; provider: string; testableSkills: number };
}

interface Ctx {
  state: AppState | null;
  loading: boolean;
  refresh: () => Promise<void>;
  patchProfile: (patch: Record<string, unknown>) => Promise<void>;
  toggle: (body: { taskId?: string; projectId?: string; done: boolean }) => Promise<void>;
  loadDemo: () => Promise<void>;
  reset: () => Promise<void>;
  busy: string | null;
}

const AppCtx = createContext<Ctx | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/state", { cache: "no-store" });
      const json = (await res.json()) as AppState;
      setState(json);
    } catch (err) {
      console.error("state refresh failed", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patchProfile = useCallback(
    async (patch: Record<string, unknown>) => {
      setBusy("profile");
      await fetch("/api/profile", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      await refresh();
      setBusy(null);
    },
    [refresh],
  );

  const toggle = useCallback(
    async (body: { taskId?: string; projectId?: string; done: boolean }) => {
      // Optimistic: flip locally so checkboxes feel instant.
      setState((prev) => {
        if (!prev) return prev;
        const progress = { ...prev.progress };
        if (body.taskId) {
          const set = new Set(progress.completedTasks);
          body.done ? set.add(body.taskId) : set.delete(body.taskId);
          progress.completedTasks = Array.from(set);
        }
        if (body.projectId) {
          const set = new Set(progress.completedProjects);
          body.done ? set.add(body.projectId) : set.delete(body.projectId);
          progress.completedProjects = Array.from(set);
        }
        return { ...prev, progress };
      });
      await fetch("/api/progress", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      await refresh();
    },
    [refresh],
  );

  const loadDemo = useCallback(async () => {
    setBusy("demo");
    await fetch("/api/demo", { method: "POST" });
    await refresh();
    setBusy(null);
  }, [refresh]);

  const reset = useCallback(async () => {
    setBusy("reset");
    await fetch("/api/reset", { method: "POST" });
    await refresh();
    setBusy(null);
  }, [refresh]);

  const value = useMemo(
    () => ({ state, loading, refresh, patchProfile, toggle, loadDemo, reset, busy }),
    [state, loading, refresh, patchProfile, toggle, loadDemo, reset, busy],
  );

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>;
}

export function useApp(): Ctx {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error("useApp must be used inside <AppProvider>");
  return ctx;
}
