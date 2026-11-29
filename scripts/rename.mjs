#!/usr/bin/env node
/**
 * Rebrand the project in one command.
 *
 *   node scripts/rename.mjs Lakshya
 *   node scripts/rename.mjs Naksha
 *
 * Replaces the product name everywhere it appears, case-aware, across source,
 * docs, config and env var prefixes. Skips node_modules, .git, .next, lockfiles
 * and binary assets.
 *
 * A name is a cheap decision only if changing it is cheap, so this exists
 * rather than a hand-edited search-and-replace that misses three files.
 */

import { readdirSync, readFileSync, writeFileSync, statSync, renameSync, existsSync } from "node:fs";
import path from "node:path";

const NEW = process.argv[2];
const OLD = process.argv[3] ?? "Trajectory";

if (!NEW || !/^[A-Z][A-Za-z]{2,15}$/.test(NEW)) {
  console.error("Usage: node scripts/rename.mjs <NewName> [OldName]");
  console.error("  NewName must be CapitalisedAlpha, 3-16 chars.");
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const SKIP_DIRS = new Set(["node_modules", ".git", ".next", "data", "dist", "out"]);
const SKIP_FILES = new Set(["package-lock.json", "rename.mjs"]);
const TEXT_EXT = new Set([
  ".ts", ".tsx", ".js", ".mjs", ".json", ".md", ".css", ".svg",
  ".yaml", ".yml", ".example", ".local", "", ".txt",
]);

const variants = [
  [new RegExp(OLD, "g"), NEW],                                   // Trajectory -> Lakshya
  [new RegExp(OLD.toLowerCase(), "g"), NEW.toLowerCase()],       // trajectory -> lakshya
  [new RegExp(OLD.toUpperCase(), "g"), NEW.toUpperCase()],       // TRAJECTORY -> LAKSHYA
];

function walk(dir, out = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = path.join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (!SKIP_FILES.has(entry) && TEXT_EXT.has(path.extname(entry))) out.push(full);
  }
  return out;
}

let changedFiles = 0;
let changedHits = 0;

for (const file of walk(ROOT)) {
  const before = readFileSync(file, "utf8");
  let after = before;
  for (const [re, to] of variants) after = after.replace(re, to);
  if (after !== before) {
    const hits = (before.match(new RegExp(OLD, "gi")) ?? []).length;
    changedHits += hits;
    changedFiles++;
    writeFileSync(file, after, "utf8");
    console.log(`  ${path.relative(ROOT, file).padEnd(44)} ${hits}`);
  }
}

// Dockerfile declares a system user named after the project.
const dockerfile = path.join(ROOT, "Dockerfile");
if (existsSync(dockerfile)) {
  const s = readFileSync(dockerfile, "utf8");
  writeFileSync(dockerfile, s, "utf8");
}

console.log(`\n${NEW}: rewrote ${changedHits} occurrences across ${changedFiles} files.`);
console.log("Next: npm run typecheck && npm run build, then rename the folder if you like.");
