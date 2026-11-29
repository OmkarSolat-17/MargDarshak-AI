/**
 * GitHub evidence.
 *
 * A public GitHub profile is the cheapest honest signal a student has, and
 * almost nobody's career tool reads it. We pull public repos (no token needed)
 * and convert languages, topics and descriptions into skill evidence, weighted
 * by how much code there is, how recent it is, and whether anyone starred it.
 *
 * Unauthenticated requests are rate limited to 60/hour per IP, so failures are
 * expected and handled as "no signal" rather than an error state.
 */

import { SKILL_BY_ID } from "../data/skills";
import { extractSkills } from "./extract";
import type { ExtractedEvidence } from "../types";

const LANGUAGE_SKILL: Record<string, string[]> = {
  JavaScript: ["javascript"],
  TypeScript: ["typescript", "javascript"],
  Python: ["python"],
  Java: ["java", "oop"],
  "C++": ["cpp"],
  C: ["c-lang"],
  "C#": ["csharp", "oop"],
  Go: ["go"],
  Rust: ["rust"],
  Ruby: ["programming-fundamentals"],
  PHP: ["programming-fundamentals"],
  Kotlin: ["kotlin"],
  Swift: ["swift"],
  Dart: ["flutter"],
  HTML: ["html-css"],
  CSS: ["html-css"],
  SCSS: ["html-css"],
  Vue: ["vue"],
  Svelte: ["javascript"],
  Shell: ["bash-scripting", "linux-cli"],
  Dockerfile: ["docker"],
  HCL: ["terraform"],
  "Jupyter Notebook": ["python", "pandas", "data-analysis"],
  R: ["r-lang"],
  SQL: ["sql"],
  PLpgSQL: ["sql", "relational-db"],
  Makefile: ["linux-cli"],
  Lua: ["programming-fundamentals"],
};

export interface GithubRepoLite {
  name: string;
  description: string | null;
  language: string | null;
  topics: string[];
  stars: number;
  forks: number;
  size: number;
  pushedAt: string;
  isFork: boolean;
}

export interface GithubReport {
  username: string;
  ok: boolean;
  error?: string;
  publicRepos: number;
  analysedRepos: number;
  totalStars: number;
  activeLast12Months: number;
  topLanguages: { language: string; repos: number; share: number }[];
  evidence: ExtractedEvidence[];
  highlights: { name: string; why: string; stars: number; language: string | null }[];
  signals: string[];
}

function monthsSince(iso: string): number {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 999;
  return (Date.now() - then) / (1000 * 60 * 60 * 24 * 30.44);
}

export async function analyseGithub(username: string): Promise<GithubReport> {
  const clean = username.trim().replace(/^@/, "").replace(/^.*github\.com\//, "").split("/")[0];
  const base: GithubReport = {
    username: clean,
    ok: false,
    publicRepos: 0,
    analysedRepos: 0,
    totalStars: 0,
    activeLast12Months: 0,
    topLanguages: [],
    evidence: [],
    highlights: [],
    signals: [],
  };

  if (!clean || !/^[A-Za-z0-9-]{1,39}$/.test(clean)) {
    return { ...base, error: "That doesn't look like a GitHub username." };
  }

  try {
    const headers: Record<string, string> = {
      accept: "application/vnd.github+json",
      "user-agent": "margdarshak-career-os",
    };
    if (process.env.GITHUB_TOKEN) headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;

    const res = await fetch(
      `https://api.github.com/users/${encodeURIComponent(clean)}/repos?per_page=100&sort=pushed`,
      { headers, signal: AbortSignal.timeout(12_000) },
    );

    if (res.status === 404) return { ...base, error: `No public GitHub user called "${clean}".` };
    if (res.status === 403) return { ...base, error: "GitHub rate limit hit (60/hr unauthenticated). Try again shortly or set GITHUB_TOKEN." };
    if (!res.ok) return { ...base, error: `GitHub returned ${res.status}.` };

    const raw = (await res.json()) as Record<string, unknown>[];
    const repos: GithubRepoLite[] = raw.map((r) => ({
      name: String(r.name ?? ""),
      description: (r.description as string | null) ?? null,
      language: (r.language as string | null) ?? null,
      topics: (r.topics as string[] | undefined) ?? [],
      stars: Number(r.stargazers_count ?? 0),
      forks: Number(r.forks_count ?? 0),
      size: Number(r.size ?? 0),
      pushedAt: String(r.pushed_at ?? ""),
      isFork: Boolean(r.fork),
    }));

    const own = repos.filter((r) => !r.isFork);
    const totalStars = own.reduce((s, r) => s + r.stars, 0);
    const active = own.filter((r) => monthsSince(r.pushedAt) <= 12);

    // -------------------------------------------------------- language mix
    const langCount = new Map<string, number>();
    const langWeight = new Map<string, number>();
    for (const r of own) {
      if (!r.language) continue;
      langCount.set(r.language, (langCount.get(r.language) ?? 0) + 1);
      // Weight by size (kB of code) and recency.
      const recency = Math.max(0.35, 1 - monthsSince(r.pushedAt) / 36);
      const bulk = Math.log10(10 + r.size);
      const starBoost = 1 + Math.min(1.2, Math.log10(1 + r.stars));
      langWeight.set(r.language, (langWeight.get(r.language) ?? 0) + recency * bulk * starBoost);
    }

    const totalRepos = Math.max(1, own.filter((r) => r.language).length);
    const topLanguages = Array.from(langCount.entries())
      .map(([language, repos]) => ({
        language,
        repos,
        share: Number(((repos / totalRepos) * 100).toFixed(1)),
      }))
      .sort((a, b) => b.repos - a.repos)
      .slice(0, 8);

    // ------------------------------------------------------------ evidence
    const acc = new Map<string, { level: number; conf: number; snippet: string; method: ExtractedEvidence["method"] }>();
    const maxWeight = Math.max(1, ...Array.from(langWeight.values()));

    for (const [language, weight] of langWeight) {
      const skillIds = LANGUAGE_SKILL[language];
      if (!skillIds) continue;
      const norm = weight / maxWeight;
      const reposIn = langCount.get(language) ?? 1;
      // 1 repo => ~42, dominant language across many repos => ~78
      const level = Math.round(Math.min(80, 34 + norm * 30 + Math.min(14, reposIn * 3.2)));
      for (const sid of skillIds) {
        if (!SKILL_BY_ID.has(sid)) continue;
        const prev = acc.get(sid);
        const conf = Math.min(0.62, 0.3 + reposIn * 0.05);
        if (!prev || level > prev.level) {
          acc.set(sid, {
            level,
            conf,
            snippet: `${reposIn} public repo${reposIn > 1 ? "s" : ""} in ${language}`,
            method: "repo-language",
          });
        }
      }
    }

    // Topics and descriptions give framework/tool level signal.
    const corpus = own
      .slice(0, 60)
      .map((r) => [r.name.replace(/[-_]/g, " "), r.description ?? "", r.topics.join(" ")].join(". "))
      .join("\n");
    const textEvidence = extractSkills(corpus, { semantic: false });
    for (const e of textEvidence.evidence) {
      const prev = acc.get(e.skillId);
      const level = Math.min(72, Math.round(e.level * 0.82));
      if (!prev || level > prev.level) {
        acc.set(e.skillId, {
          level,
          conf: Math.min(0.55, e.confidence),
          snippet: `Mentioned across repo topics/descriptions`,
          method: "repo-topic",
        });
      }
    }

    const evidence: ExtractedEvidence[] = Array.from(acc.entries()).map(([skillId, v]) => ({
      skillId,
      name: SKILL_BY_ID.get(skillId)?.name ?? skillId,
      level: v.level,
      confidence: Number(v.conf.toFixed(2)),
      snippet: v.snippet,
      method: v.method,
    }));
    evidence.sort((a, b) => b.level * b.confidence - a.level * a.confidence);

    // ------------------------------------------------------------ narrative
    const highlights = [...own]
      .sort((a, b) => b.stars * 10 + b.size / 100 - (a.stars * 10 + a.size / 100))
      .slice(0, 3)
      .map((r) => ({
        name: r.name,
        stars: r.stars,
        language: r.language,
        why:
          r.stars > 2
            ? `${r.stars} stars — lead with this one`
            : r.size > 2000
              ? "Your largest codebase — most interview material lives here"
              : "Most recent substantial work",
      }));

    const signals: string[] = [];
    if (own.length === 0) signals.push("No original public repos — forks don't count as evidence to a reviewer.");
    if (active.length === 0 && own.length > 0) signals.push("Nothing pushed in 12 months. Recency is read as interest.");
    else if (active.length >= 5) signals.push(`${active.length} repos active in the last year — consistency reads well.`);
    if (own.filter((r) => r.description).length / Math.max(1, own.length) < 0.5)
      signals.push("Over half your repos have no description. That's a 60-second fix with outsized payoff.");
    if (totalStars === 0 && own.length > 3)
      signals.push("Zero stars across your repos — nobody has found them. Add READMEs with screenshots and share them.");
    if (topLanguages.length >= 4)
      signals.push(`Spread across ${topLanguages.length} languages. Breadth is fine; make sure one of them has real depth.`);

    return {
      ...base,
      ok: true,
      publicRepos: repos.length,
      analysedRepos: own.length,
      totalStars,
      activeLast12Months: active.length,
      topLanguages,
      evidence,
      highlights,
      signals,
    };
  } catch (err) {
    return { ...base, error: `Couldn't reach GitHub: ${(err as Error).message}` };
  }
}
