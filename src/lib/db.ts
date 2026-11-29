/**
 * Data access.
 *
 * A thin, typed layer over the document store in `store.ts`, which picks
 * Node's built-in SQLite when it's available and falls back to a JSON file
 * otherwise. Nothing here needs to know which one it got.
 *
 * Sessions are anonymous: a uuid in an httpOnly cookie. No auth to build, no
 * auth to demo, and nothing personal leaves the machine it runs on.
 */

import { store } from "./store";
import type { Profile, ProgressState, AssessmentResult } from "./types";

export { storageBackend } from "./store";

const USERS = "users";
const PROGRESS = "progress";
const ASSESSMENTS = "assessments";
const CHAT = "chat";

// ------------------------------------------------------------------ profiles

export function getProfile(userId: string): Profile | null {
  return store().read<Profile>(USERS, userId);
}

export function saveProfile(profile: Profile): void {
  store().write(USERS, profile.id, { ...profile, updatedAt: Date.now() });
}

export function deleteUser(userId: string): void {
  const s = store();
  s.remove(USERS, userId);
  s.remove(PROGRESS, userId);
  s.remove(ASSESSMENTS, userId);
  s.remove(CHAT, userId);
}

// ------------------------------------------------------------------ progress

const EMPTY_PROGRESS: ProgressState = {
  completedTasks: [],
  completedProjects: [],
  history: [],
  snapshots: [],
};

export function getProgress(userId: string): ProgressState {
  const saved = store().read<ProgressState>(PROGRESS, userId);
  return saved ? { ...EMPTY_PROGRESS, ...saved } : { ...EMPTY_PROGRESS };
}

export function saveProgress(userId: string, state: ProgressState): void {
  store().write(PROGRESS, userId, state);
}

// --------------------------------------------------------------- assessments

export function saveAssessment(userId: string, result: AssessmentResult): void {
  const s = store();
  const existing = s.readList<AssessmentResult>(ASSESSMENTS, userId).filter((a) => a.id !== result.id);
  s.writeList(ASSESSMENTS, userId, [result, ...existing].slice(0, 20));
}

export function listAssessments(userId: string, limit = 10): AssessmentResult[] {
  return store()
    .readList<AssessmentResult>(ASSESSMENTS, userId)
    .sort((a, b) => b.finishedAt - a.finishedAt)
    .slice(0, limit);
}

// ---------------------------------------------------------------------- chat

export interface ChatRow {
  id: number;
  role: "user" | "assistant";
  content: string;
  meta: Record<string, unknown> | null;
  createdAt: number;
}

/** Keep transcripts bounded so a long session can't grow without limit. */
const CHAT_CAP = 200;

export function appendChat(
  userId: string,
  role: "user" | "assistant",
  content: string,
  meta?: Record<string, unknown>,
): void {
  const s = store();
  const rows = s.readList<ChatRow>(CHAT, userId);
  const next: ChatRow = {
    id: (rows[rows.length - 1]?.id ?? 0) + 1,
    role,
    content,
    meta: meta ?? null,
    createdAt: Date.now(),
  };
  s.writeList(CHAT, userId, [...rows, next].slice(-CHAT_CAP));
}

export function getChat(userId: string, limit = 60): ChatRow[] {
  return store().readList<ChatRow>(CHAT, userId).slice(-limit);
}

export function clearChat(userId: string): void {
  store().writeList(CHAT, userId, []);
}
