<div align="center">

# Trajectory

### An AI Career Development OS that turns career confusion into a compiled, evidence-based plan.

**Built for the UnsaidTalks “Build Your Career AI” Hackathon**

`Next.js 15` · `TypeScript` · `SQLite` · `Zero API keys required`

</div>

---

## 🎥 Demo video

> **▶️ Watch the 3-minute walkthrough: [ADD YOUR SCREEN-RECORDING LINK HERE]**

<!--
  Replace the line above with your unlisted YouTube / Loom / Drive link before submitting.
  A `demo/` folder is also fine if you'd rather commit the MP4 directly:
      ![demo](demo/trajectory-demo.gif)
-->

---

## The problem, stated honestly

Students are not short of career advice. They are drowning in it — roadmaps on
YouTube, “top 10 skills” threads, seniors with contradictory opinions, and a
placement season that arrives faster than the advice can be acted on.

What they actually lack is three things:

1. **An honest measurement of where they stand.** Self-rating is the least
   reliable signal in career tooling. Students under-rate what they can do and
   badly over-rate what they have only watched a tutorial about.
2. **A defensible target.** “Become a Data Scientist” is a wish. “You are 63%
   of the way to Backend Engineer and 18 weeks out at 12 hrs/week” is a plan.
3. **An ordering.** Most roadmaps are flat lists. Real skills have
   prerequisites; studying them out of order is the single biggest source of
   wasted student hours.

**Career confusion is a measurement problem, not a motivation problem.**
Trajectory is built on that premise.

---

## What it does

| | |
|---|---|
| **Evidence ingestion** | Parses a resume (PDF / text) and a public GitHub profile into skill signals *with quoted evidence*. `"reduced p95 from 800ms to 120ms"` is read as a far stronger claim than `"familiar with performance"`. |
| **Adaptive assessment** | A real 2-parameter-logistic IRT test. Each question is selected by maximum Fisher information at your current ability estimate. Converges in ~12 minutes and shows its θ / standard-error live. |
| **Explainable career matching** | 24 roles scored on skill fit (60%) + interest fit (25%) + market reality (15%), with an explicit penalty for hard blockers. Every point is traceable to a named skill. |
| **Skill-gap analysis** | Gaps ranked by *return on hours*, not by size — importance × deficit × market demand × unlock-factor ÷ learning cost. |
| **Prerequisite-aware roadmap** | Gaps topologically sorted over a 145-node skill DAG (170 prerequisite edges), then packed into your real weekly availability across phases and weeks. |
| **Set-cover project selection** | Portfolio projects chosen greedily to exercise the maximum share of your prioritised gaps per hour invested. |
| **Job-description fit** | Paste any real posting, get an apply / don't-apply verdict with the must-have gaps that would bin your resume. |
| **Grounded AI mentor** | Answers built from a grounding block containing your real numbers. You can open the block and read exactly what it was given. |
| **Progress & readiness** | A Career Readiness Score with five auditable components, tracked over time and projected forward along the plan. |

---

## 🧠 How the “AI” actually works

> **Design rule: the product must be 100% functional with zero API keys.**
> Clone, `npm install`, `npm run dev` — everything below runs locally.
> A language model, *when you configure one*, only rewrites narrative prose.
> It never decides a score, a match, or a plan.

### 1. A hand-built semantic vector space — `src/lib/ai/embed.ts`
No embedding API, no model download. We build our own 384-dimensional space:
unigrams + bigrams + character 4-grams, IDF-weighted against a corpus
assembled from our own skill / role / project catalogue, then signed-hashed
and L2-normalised. Cosine similarity in that space powers semantic skill
extraction and “describe your dream job” role search.

### 2. Two-pass evidence extraction — `src/lib/ai/extract.ts`
* **Lexical pass** — word-boundary matching against a 699-entry alias table.
  High precision, and it gives us the quote to show the user.
* **Semantic pass** — every sentence we failed to attribute is embedded and
  compared against the skill space, so *“built a service processing 2M events
  through a broker”* surfaces **message-queues** with no keyword present.
* **Cue bands** — proficiency is estimated from surrounding language.
  `architected / 3 years / in production` ≫ `built / implemented` ≫
  `used / coursework` ≫ `familiar with / learning`.

### 3. Adaptive assessment, 2PL IRT — `src/lib/ai/irt.ts`
```
P(correct | θ) = c + (1 − c) / (1 + e^(−a(θ − b)))
I(θ)           = a²(P − c)²(1 − P) / ((1 − c)²P)
```
Ability is estimated by **EAP over a fixed grid with a normal prior** — stable
with very few items, unlike raw MLE which diverges to ±∞ on an all-correct run.
Your resume supplies the prior, so question one isn't a coin flip. Testing
stops per-skill once SE < 0.52. Final levels are a **precision-weighted blend**
of quiz evidence and prior evidence.

### 4. Explainable matching — `src/lib/ai/match.ts`
Weighted attainment over each role's requirement vector, *plus a blocker
penalty* — because a plain average lets someone “match” a backend role with
zero SQL. Returns per-skill contributions in percentage points, so a student
can argue with the recommendation instead of just receiving it.

### 5. Return-on-hours gap ranking — `src/lib/ai/gap.ts`
```
priority = (weight × deficit × demand × blocking-factor) ÷ log₂(2 + hours/8)
```
`blocking-factor` is what makes the ordering non-obvious and genuinely useful:
a skill that unlocks three other required skills is promoted even when its own
weight is moderate.

### 6. The planner — `src/lib/ai/planner.ts`
1. **Order** — Kahn's algorithm over the prerequisite DAG, tie-broken by
   return-on-hours. You will never be told to learn Kubernetes before Docker.
2. **Schedule** — pack into weeks against real availability, reserving **35% of
   every week for building rather than consuming**. Anything that doesn't fit
   the horizon is *explicitly deferred and named*, never silently compressed.
3. **Prove** — **greedy weighted set-cover** picks the fewest projects covering
   the most gap-priority mass per hour, placed in the earliest phase where
   ~40% of their skills are taught.

### 7. Grounded mentor — `src/lib/ai/mentor.ts`
A grounding block is assembled from the engine (profile, readiness breakdown,
match table, gap list with hours, roadmap, this week's tasks). Then:
* **No key** → the question is embedded and classified against 12 intent
  prototypes, and answered from real profile data. Templated, never generic —
  every answer cites your actual numbers.
* **With a key** → the same grounding plus the deterministic draft go to the
  model, which is instructed to keep every number exactly as given.

The **“Grounding” toggle in the mentor UI shows you the raw block.** That
transparency is the point.

---

## 🏗 Architecture

```
┌──────────────────────── Next.js 15 App Router ────────────────────────┐
│                                                                        │
│  UI (React 19, Tailwind v4, Recharts)                                  │
│    /dashboard  /assessment  /careers  /roadmap  /jd-fit  /mentor       │
│                              │                                         │
│                      GET /api/state  ← one call returns everything     │
│                              │                                         │
│  ┌───────────────────────────▼─────────────────────────────────────┐   │
│  │                    DETERMINISTIC ENGINE                          │   │
│  │                                                                  │   │
│  │  embed.ts ──▶ extract.ts ──▶ profile.ts (evidence fusion)        │   │
│  │  irt.ts   ──────────────────▶      │                             │   │
│  │  github.ts ─────────────────▶      ▼                             │   │
│  │                              match.ts ──▶ gap.ts ──▶ planner.ts  │   │
│  │                                   └──────▶ readiness.ts          │   │
│  │                                            jdfit.ts              │   │
│  └───────────────────────────┬─────────────────────────────────────┘   │
│                              │                                         │
│                     mentor.ts (grounding)                              │
│                              │                                         │
│                     llm.ts ──┴──▶ optional: Anthropic / OpenAI /       │
│                                   Google / Ollama   (prose only)       │
│                                                                        │
│  Storage: SQLite (better-sqlite3) — anonymous cookie session,          │
│           created and migrated on first run. No auth, no signup.       │
└────────────────────────────────────────────────────────────────────────┘
```

### Knowledge base (hand-authored, `src/lib/data/`)
| File | Contents |
|---|---|
| `skills.ts` | 145 skills — category, learning hours, market demand, **prerequisite edges** |
| `roles.ts` | 24 roles — 323 weighted requirement entries, India salary bands, demand index, day-in-the-life |
| `questions.ts` | 199 IRT-calibrated items across 76 skills, each with difficulty `b`, discrimination `a` and an explanation |
| `projects.ts` | 36 portfolio projects with explicit skill-coverage sets for the set-cover solver |
| `resources.ts` | 116 curated learning resources, free-first |

---

## 🚀 Getting started

```bash
git clone <this-repo>
cd trajectory
npm install
npm run dev
```

Open **http://localhost:3000** → click **“Load demo student”** in the sidebar.

That's it. No `.env`, no database setup, no API key, no signup.

### Seeing it with your own data
1. **Onboarding** → paste your resume (or upload a PDF) and enter a GitHub username.
2. **Assessment** → 12 minutes, adaptive.
3. **Careers** → set a target role.
4. **Roadmap** → your plan. Move the hours/week slider and watch it recompute.
5. **Job Fit** → paste a real posting from LinkedIn/Unstop.

### Optional: enable the LLM layer
```bash
cp .env.example .env.local
# set exactly one key, then restart
```
The sidebar badge switches from `Deterministic` to the detected provider.
Everything else behaves identically — that's the point.

---

## 📁 Project structure

```
src/
├── app/
│   ├── page.tsx                 landing
│   ├── (app)/                   authenticated-feel shell
│   │   ├── dashboard/           readiness, radar, this week, projection
│   │   ├── onboarding/          resume + GitHub ingestion, interests, constraints
│   │   ├── assessment/          adaptive quiz with live IRT diagnostics
│   │   ├── careers/             discovery grid + explainable role deep-dive
│   │   ├── roadmap/             phases, critical path, week-by-week, export
│   │   ├── jd-fit/              job-description analyser
│   │   └── mentor/              grounded chat
│   └── api/                     state, profile, ingest, assessment, role,
│                                progress, jd-fit, mentor, demo, reset, export
├── components/                  Shell, providers, charts, UI primitives
└── lib/
    ├── ai/                      embed · extract · irt · match · gap ·
    │                            planner · readiness · github · jdfit ·
    │                            mentor · llm
    ├── data/                    skills · roles · questions · projects ·
    │                            resources · demo
    ├── db.ts  profile.ts  session.ts  types.ts
```

---

## 🎯 Design decisions worth defending

**Deterministic core, optional LLM.** Hackathon demos die when an API key
rate-limits on stage. More importantly, a career recommendation a student
can't audit is a career recommendation they shouldn't trust. Every number here
has a formula behind it, and the UI shows the formula's inputs.

**Self-report is treated as a prior, not as truth.** It seeds the IRT estimate
and is then overwritten by evidence. Unverified skills are explicitly
discounted in the readiness score — and the UI tells the user that's happening.

**The plan is allowed to say no.** If the horizon can't fit the work, skills
are *deferred by name* with a reason, rather than crushed into a fantasy
timeline. Most roadmap tools quietly promise everything.

**Honest about hours.** Learning is modelled as non-linear — the last 20 points
of a skill cost more than the first 50 — so estimates look longer than the
internet's. That's intentional.

**35% of every week is reserved for building.** The single most common failure
mode in self-taught plans is 100% consumption, 0% production.

---

## ⚠️ Limitations (stated up front)

* **Salary and demand figures are a seeded 2025-26 India reference dataset**,
  not a live market feed. They're directional, and the UI labels them as such
  everywhere they appear.
* **The item bank covers 76 of the 145 skills.** Skills without items can
  still be extracted and planned for, just not quiz-verified.
* **Resume parsing is heuristic.** It's strong on conventional Indian student
  resumes and will miss things in heavily designed two-column PDFs.
* **GitHub import is unauthenticated** by default (60 req/hr per IP). Set
  `GITHUB_TOKEN` to raise it.
* **Anonymous sessions.** A cookie identifies you; there is no login, so
  clearing cookies starts you fresh. Deliberate for a hackathon build.

---

## 🧪 Verifying it works

```bash
npm run typecheck     # full TS strict pass, zero errors
npm run build         # production build
```

The **demo seed is not fake data** — `/api/demo` feeds a realistic resume
through the *real* extraction pipeline and simulates the adaptive assessment
against the *real* IRT model using fixed latent abilities and a seeded PRNG.
Everything the demo shows comes out of the same code path a live user hits.

---

## Mapping to the judging criteria

| Criterion | Where to look |
|---|---|
| **Functionality** | Nine working surfaces, end-to-end, from raw resume text to an exportable week-by-week plan. |
| **Meaningful AI integration** | IRT psychometrics, a hand-built TF-IDF vector space, topological scheduling, greedy set-cover, and an explicitly grounded LLM layer that can't hallucinate your numbers. |
| **User experience** | One-click demo, live recomputation on every slider, keyboard-driven assessment, and explainability surfaced rather than hidden. |
| **Innovation** | Evidence-weighted skill estimation, return-on-hours gap ranking, prerequisite-aware planning, set-cover project selection, and a JD analyser that tells you *not* to apply. |

---

<div align="center">

**Trajectory** — because “study harder” was never the advice anyone needed.

</div>
