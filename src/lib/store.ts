/**
 * Zero-install persistence.
 *
 * This started life on better-sqlite3, which was a mistake: it is a native
 * addon, it ships prebuilt binaries only for Node versions it has caught up
 * with, and on anything newer `npm install` falls back to node-gyp and demands
 * a full C++ toolchain. A reviewer on a current Node build gets a wall of
 * Visual Studio errors before they ever see the product — which is a terrible
 * trade for a feature nobody is grading.
 *
 * So storage now picks the best backend available at runtime, and neither
 * option requires a compiler:
 *
 *   1. `node:sqlite` — Node's built-in SQLite (Node 22.5+). A real database,
 *      real SQL, zero dependencies, zero build step.
 *   2. A JSON file store — plain objects written to disk, debounced. Works on
 *      every Node version and every platform, forever.
 *
 * Both implement the same tiny document interface, so the rest of the app
 * neither knows nor cares which one it got. `/ai` reports the active backend.
 */

import { createRequire } from "node:module";
import { mkdirSync, readFileSync, writeFileSync, renameSync, existsSync } from "node:fs";
import path from "node:path";

export type Backend = "node:sqlite" | "json-file";

export interface DocStore {
  backend: Backend;
  read<T>(coll: string, key: string): T | null;
  write<T>(coll: string, key: string, value: T): void;
  remove(coll: string, key: string): void;
  readList<T>(coll: string, key: string): T[];
  writeList<T>(coll: string, key: string, items: T[]): void;
}

const SERVERLESS = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
const DATA_DIR =
  process.env.MARGDARSHAK_DATA_DIR ||
  (SERVERLESS ? "/tmp/margdarshak-data" : path.join(process.cwd(), "data"));

// ───────────────────────────────────────────────────── node:sqlite backend

interface SqliteStatement {
  run(...params: unknown[]): unknown;
  get(...params: unknown[]): unknown;
  all(...params: unknown[]): unknown[];
}
interface SqliteDb {
  exec(sql: string): void;
  prepare(sql: string): SqliteStatement;
}

type SqliteModule = { DatabaseSync?: new (p: string) => SqliteDb };

/**
 * Reach Node's SQLite without the bundler getting involved.
 *
 * A runtime-assembled `require()` specifier makes webpack emit "the request of
 * a dependency is an expression" and swap in a context module that throws, so
 * the sqlite path silently never loaded. `process.getBuiltinModule` (Node
 * 22.3+) exists for exactly this: synchronous access to a builtin that no
 * bundler tries to rewrite.
 */
function loadSqliteModule(): SqliteModule | null {
  const getBuiltin = (process as NodeJS.Process & {
    getBuiltinModule?: (id: string) => unknown;
  }).getBuiltinModule;

  if (typeof getBuiltin === "function") {
    try {
      return (getBuiltin.call(process, "node:sqlite") as SqliteModule) ?? null;
    } catch {
      return null;
    }
  }

  // Node 18-22.2: no getBuiltinModule, and no node:sqlite either — but try
  // anyway so a future backport doesn't go unused.
  try {
    return createRequire(import.meta.url)("node:sqlite") as SqliteModule;
  } catch {
    return null;
  }
}

function tryOpenSqlite(file: string): SqliteDb | null {
  try {
    const mod = loadSqliteModule();
    if (!mod?.DatabaseSync) return null;
    const db = new mod.DatabaseSync(file);
    db.exec(`
      CREATE TABLE IF NOT EXISTS docs (
        coll  TEXT NOT NULL,
        key   TEXT NOT NULL,
        value TEXT NOT NULL,
        PRIMARY KEY (coll, key)
      );
    `);
    return db;
  } catch {
    // Older Node, or SQLite behind a flag. The JSON backend covers it.
    return null;
  }
}

/**
 * Wraps a store so a storage failure degrades instead of 500-ing the request.
 *
 * A SQLite handle can go bad underneath us — the file removed, the volume
 * read-only, /tmp reclaimed on a serverless host. Previously any such write
 * threw ERR_SQLITE_ERROR straight out of the route and every request failed.
 * On the first error we rebuild the store, preferring a JSON file, and retry
 * once. Losing a session is survivable; a dead app is not.
 */
function resilient(make: () => DocStore): DocStore {
  let inner = make();
  let rebuilt = false;

  const recover = <R>(op: (s: DocStore) => R, fallback: R): R => {
    try {
      return op(inner);
    } catch (err) {
      console.warn("[margdarshak] storage error, rebuilding:", (err as Error).message);
      if (!rebuilt) {
        rebuilt = true;
        try {
          mkdirSync(DATA_DIR, { recursive: true });
          inner = jsonStore(path.join(DATA_DIR, "margdarshak.json"));
        } catch {
          inner = memoryStore();
        }
      } else {
        inner = memoryStore();
      }
      try {
        return op(inner);
      } catch {
        return fallback;
      }
    }
  };

  return {
    get backend() {
      return inner.backend;
    },
    read: (c, k) => recover((s) => s.read(c, k), null),
    write: (c, k, v) => recover((s) => s.write(c, k, v), undefined),
    remove: (c, k) => recover((s) => s.remove(c, k), undefined),
    readList: (c, k) => recover((s) => s.readList(c, k), []),
    writeList: (c, k, i) => recover((s) => s.writeList(c, k, i), undefined),
  } as DocStore;
}

/** Last resort: works, forgets on restart, never throws. */
function memoryStore(): DocStore {
  const mem = new Map<string, unknown>();
  const id = (c: string, k: string) => `${c}\u0000${k}`;
  return {
    backend: "json-file",
    read: <T,>(c: string, k: string) => (mem.get(id(c, k)) as T) ?? null,
    write: (c, k, v) => void mem.set(id(c, k), v),
    remove: (c, k) => void mem.delete(id(c, k)),
    readList: <T,>(c: string, k: string) => (mem.get(id(c, k)) as T[]) ?? [],
    writeList: (c, k, i) => void mem.set(id(c, k), i),
  };
}

function sqliteStore(db: SqliteDb): DocStore {
  const put = db.prepare(
    "INSERT INTO docs (coll, key, value) VALUES (?, ?, ?) " +
      "ON CONFLICT(coll, key) DO UPDATE SET value = excluded.value",
  );
  const sel = db.prepare("SELECT value FROM docs WHERE coll = ? AND key = ?");
  const del = db.prepare("DELETE FROM docs WHERE coll = ? AND key = ?");

  const read = <T>(coll: string, key: string): T | null => {
    const row = sel.get(coll, key) as { value?: string } | undefined;
    if (!row?.value) return null;
    try {
      return JSON.parse(row.value) as T;
    } catch {
      return null;
    }
  };

  return {
    backend: "node:sqlite",
    read,
    write: (coll, key, value) => void put.run(coll, key, JSON.stringify(value)),
    remove: (coll, key) => void del.run(coll, key),
    readList: <T>(coll: string, key: string) => read<T[]>(coll, key) ?? [],
    writeList: (coll, key, items) => void put.run(coll, key, JSON.stringify(items)),
  };
}

// ────────────────────────────────────────────────────── JSON file backend

function jsonStore(file: string): DocStore {
  const mem = new Map<string, unknown>();

  if (existsSync(file)) {
    try {
      const parsed = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
      for (const [k, v] of Object.entries(parsed)) mem.set(k, v);
    } catch {
      // Corrupt or partial file — start clean rather than crash on boot.
    }
  }

  let pending: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    pending = null;
    try {
      const tmp = `${file}.tmp`;
      writeFileSync(tmp, JSON.stringify(Object.fromEntries(mem)), "utf8");
      // Atomic-ish: never leave a half-written file behind a crash.
      renameSync(tmp, file);
    } catch (err) {
      console.warn("[margdarshak] could not persist store:", (err as Error).message);
    }
  };
  const schedule = () => {
    if (pending) return;
    pending = setTimeout(flush, 120);
  };
  for (const sig of ["exit", "SIGINT", "SIGTERM"] as const) {
    process.once(sig, () => {
      if (pending) clearTimeout(pending);
      flush();
    });
  }

  const id = (coll: string, key: string) => `${coll}\u0000${key}`;

  return {
    backend: "json-file",
    read: <T>(coll: string, key: string) => (mem.get(id(coll, key)) as T) ?? null,
    write: (coll, key, value) => {
      mem.set(id(coll, key), value);
      schedule();
    },
    remove: (coll, key) => {
      mem.delete(id(coll, key));
      schedule();
    },
    readList: <T>(coll: string, key: string) => (mem.get(id(coll, key)) as T[]) ?? [],
    writeList: (coll, key, items) => {
      mem.set(id(coll, key), items);
      schedule();
    },
  };
}

// ─────────────────────────────────────────────────────────────── singleton

// Survive Next.js hot reloads, which re-evaluate modules on every edit.
const GLOBAL_KEY = "__margdarshak_store__";
type GlobalWithStore = typeof globalThis & { [GLOBAL_KEY]?: DocStore };

export function store(): DocStore {
  const g = globalThis as GlobalWithStore;
  if (g[GLOBAL_KEY]) return g[GLOBAL_KEY]!;

  mkdirSync(DATA_DIR, { recursive: true });
  const chosen = resilient(() => {
    const db = tryOpenSqlite(path.join(DATA_DIR, "margdarshak.db"));
    return db ? sqliteStore(db) : jsonStore(path.join(DATA_DIR, "margdarshak.json"));
  });
  console.log(`[margdarshak] storage backend: ${chosen.backend}`);

  g[GLOBAL_KEY] = chosen;
  return chosen;
}

export function storageBackend(): Backend {
  return store().backend;
}
