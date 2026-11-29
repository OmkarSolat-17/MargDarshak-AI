/**
 * Storage.
 *
 * SQLite via better-sqlite3 — a real database with real schema, but zero
 * setup for whoever clones this repo. The file lives in ./data and is created
 * and migrated on first import.
 *
 * Sessions are anonymous: a uuid in an httpOnly cookie. No auth to build, no
 * auth to demo, and nothing personal leaves the machine it runs on.
 */

import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { Profile, ProgressState, AssessmentResult } from "./types";

/**
 * Serverless platforms give you a read-only bundle with a writable /tmp, so
 * fall back there rather than crashing on first write. Note that /tmp is
 * per-instance and ephemeral — fine for a hosted demo, not for real users.
 * For a persistent deployment, run `npm start` on a host with a disk, or point
 * TRAJECTORY_DATA_DIR at a mounted volume.
 */
const SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR =
  process.env.TRAJECTORY_DATA_DIR ||
  (SERVERLESS ? "/tmp/trajectory-data" : path.join(process.cwd(), "data"));

let _db: Database.Database | null = null;

export function db(): Database.Database {
  if (_db) return _db;
  mkdirSync(DATA_DIR, { recursive: true });
  const instance = new Database(path.join(DATA_DIR, "trajectory.db"));
  instance.pragma("journal_mode = WAL");
  instance.pragma("foreign_keys = ON");
  migrate(instance);
  _db = instance;
  return instance;
}

function migrate(d: Database.Database) {
  d.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id          TEXT PRIMARY KEY,
      created_at  INTEGER NOT NULL,
      profile     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS progress (
      user_id     TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      state       TEXT NOT NULL,
      updated_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS assessments (
      id          TEXT PRIMARY KEY,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      created_at  INTEGER NOT NULL,
      payload     TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role        TEXT NOT NULL,
      content     TEXT NOT NULL,
      meta        TEXT,
      created_at  INTEGER NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_chat_user ON chat_messages(user_id, id);
    CREATE INDEX IF NOT EXISTS idx_assess_user ON assessments(user_id, created_at);
  `);
}

// ------------------------------------------------------------------ profiles

export function getProfile(userId: string): Profile | null {
  const row = db().prepare("SELECT profile FROM users WHERE id = ?").get(userId) as
    | { profile: string }
    | undefined;
  return row ? (JSON.parse(row.profile) as Profile) : null;
}

export function saveProfile(profile: Profile): void {
  const payload = JSON.stringify({ ...profile, updatedAt: Date.now() });
  db()
    .prepare(
      `INSERT INTO users (id, created_at, profile) VALUES (?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET profile = excluded.profile`,
    )
    .run(profile.id, profile.createdAt, payload);
}

export function deleteUser(userId: string): void {
  db().prepare("DELETE FROM users WHERE id = ?").run(userId);
}

// ------------------------------------------------------------------ progress

const EMPTY_PROGRESS: ProgressState = { completedTasks: [], completedProjects: [], history: [], snapshots: [] };

export function getProgress(userId: string): ProgressState {
  const row = db().prepare("SELECT state FROM progress WHERE user_id = ?").get(userId) as
    | { state: string }
    | undefined;
  if (!row) return { ...EMPTY_PROGRESS };
  try {
    return { ...EMPTY_PROGRESS, ...(JSON.parse(row.state) as ProgressState) };
  } catch {
    return { ...EMPTY_PROGRESS };
  }
}

export function saveProgress(userId: string, state: ProgressState): void {
  db()
    .prepare(
      `INSERT INTO progress (user_id, state, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at`,
    )
    .run(userId, JSON.stringify(state), Date.now());
}

// --------------------------------------------------------------- assessments

export function saveAssessment(userId: string, result: AssessmentResult): void {
  db()
    .prepare("INSERT OR REPLACE INTO assessments (id, user_id, created_at, payload) VALUES (?, ?, ?, ?)")
    .run(result.id, userId, result.finishedAt || Date.now(), JSON.stringify(result));
}

export function listAssessments(userId: string, limit = 10): AssessmentResult[] {
  const rows = db()
    .prepare("SELECT payload FROM assessments WHERE user_id = ? ORDER BY created_at DESC LIMIT ?")
    .all(userId, limit) as { payload: string }[];
  return rows.map((r) => JSON.parse(r.payload) as AssessmentResult);
}

// ---------------------------------------------------------------------- chat

export interface ChatRow {
  id: number;
  role: "user" | "assistant";
  content: string;
  meta: Record<string, unknown> | null;
  createdAt: number;
}

export function appendChat(
  userId: string,
  role: "user" | "assistant",
  content: string,
  meta?: Record<string, unknown>,
): void {
  db()
    .prepare("INSERT INTO chat_messages (user_id, role, content, meta, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(userId, role, content, meta ? JSON.stringify(meta) : null, Date.now());
}

export function getChat(userId: string, limit = 60): ChatRow[] {
  const rows = db()
    .prepare("SELECT id, role, content, meta, created_at FROM chat_messages WHERE user_id = ? ORDER BY id ASC LIMIT ?")
    .all(userId, limit) as { id: number; role: string; content: string; meta: string | null; created_at: number }[];
  return rows.map((r) => ({
    id: r.id,
    role: r.role as "user" | "assistant",
    content: r.content,
    meta: r.meta ? JSON.parse(r.meta) : null,
    createdAt: r.created_at,
  }));
}

export function clearChat(userId: string): void {
  db().prepare("DELETE FROM chat_messages WHERE user_id = ?").run(userId);
}
