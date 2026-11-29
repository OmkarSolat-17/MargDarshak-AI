<div align="center">

<img src="src/app/icon.svg" width="76" alt="MargDarshak AI" />

# MargDarshak AI

**मार्गदर्शक** — _“the one who shows the way”_

### An AI-powered career development platform that turns career confusion into a target you can defend.

<br/>

[![Hackathon](https://img.shields.io/badge/UnsaidTalks-Build%20Your%20Career%20AI-6366f1?style=for-the-badge)](https://unstop.com/)
[![License](https://img.shields.io/badge/License-MIT-22d3ee?style=for-the-badge)](LICENSE)

<br/>

![Next.js](https://img.shields.io/badge/Next.js_15-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript_strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Tailwind](https://img.shields.io/badge/Tailwind_v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)
![SQLite](https://img.shields.io/badge/node%3Asqlite-003B57?style=flat-square&logo=sqlite&logoColor=white)

![Zero keys](https://img.shields.io/badge/works_with-zero_API_keys-34d399?style=flat-square)
![No native deps](https://img.shields.io/badge/native_dependencies-none-34d399?style=flat-square)
![Typecheck](https://img.shields.io/badge/tsc_--noEmit-0_errors-34d399?style=flat-square)
![Touchpoints](https://img.shields.io/badge/AI_touchpoints-16-818cf8?style=flat-square)
![Skills](https://img.shields.io/badge/skill_graph-145_nodes_·_170_edges-818cf8?style=flat-square)
![Roles](https://img.shields.io/badge/roles-24_modelled-818cf8?style=flat-square)

</div>

---

## 🎥 Try it / watch it

<div align="center">

|                   |                                                                                                                                 |
| :---------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| ▶️ **Demo video** | **[Watch the walkthrough on Google Drive](https://drive.google.com/file/d/12p-Q0qFchdQ_Tht5-ngOaQMt1RwsXgLv/view?usp=sharing)** |
| 🌐 **Live app**   | **[marg-darshak-ai.vercel.app](https://marg-darshak-ai.vercel.app/)**                                                           |
| 🧪 **No signup**  | Open the live app and press **Load demo student** — a full profile in one click                                                 |

</div>

> Screen recording of the live, working project. Both links are open to anyone —
> no Google sign-in, no account, no API key needed to explore the deployment.

---

## Contents

[The problem](#the-problem-stated-honestly) ·
[What it does](#what-it-does) ·
[Screenshots](#-screenshots) ·
[How the AI works](#-how-the-ai-actually-works--hybrid-intelligence) ·
[Calibration](#-calibrated-against-the-briefs-own-examples) ·
[Architecture](#-architecture) ·
[Run it](#-getting-started) ·
[AI disclosure](#-ai-tools-apis-and-services-used) ·
[Evaluation map](#-mapping-to-the-evaluation-criteria) ·
[Limitations](#️-limitations-stated-up-front)

---

## The problem, stated honestly

Students are not short of career advice. They are drowning in it — roadmaps on
YouTube, “top 10 skills” threads, seniors with contradictory opinions, and a
placement season that arrives faster than the advice can be acted on.

What they actually lack is three things:

> **1. An honest measurement of where they stand.** Self-rating is the least reliable signal in career tooling. Students under-rate what they can do and badly over-rate what they have only watched a tutorial about.
>
> **2. A target they can defend.** “Become a Data Scientist” is a wish. “You’re a 76% fit but only 7% ready; 12 weeks gets you to Foundation” is a plan.
>
> **3. An ordering.** Most roadmaps are flat lists. Real skills have prerequisites, and studying them out of order is the single biggest source of wasted student hours.

### **Career confusion is a measurement problem, not a motivation problem.**

The navigation is deliberately grouped into the brief’s own three questions —
**Where I stand → Where I’m going → What I do next** — so the product reads as
one journey rather than a drawer of AI tools.

---

## What it does

|     | Surface                   | What it gives the student                                                                                                                                     |
| :-: | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 🧭  | **Guided discovery**      | For “Career Goal: Not sure” — forced choices between _pairs of real work_, adaptively selected, inferring interests from behaviour rather than self-labelling |
| 📄  | **Onboarding**            | Resume (PDF / text) + public GitHub → skill signals **with quoted evidence** and a confidence per skill                                                       |
| 🎯  | **Adaptive assessment**   | A real 2-parameter-logistic IRT test. Each item chosen by maximum Fisher information at your current ability estimate                                         |
| 🗺️  | **Career map**            | 24 roles on a **Fit × Readiness** plot with four honest quadrants. Being early is not the same as being wrong                                                 |
| ✨  | **Open-world roles**      | Describe _any_ career — AI synthesises a new role profile with a validated requirement vector, and the deterministic engine scores you against it             |
| 📊  | **Skill-gap analysis**    | Gaps ranked by **return on hours**, split technical vs professional, with prerequisite blockers named                                                         |
| 🛣️  | **Learning roadmap**      | Prerequisite-correct plan that **fits the weeks you actually have**, opening on _“Do this next”_, with deferred work stated explicitly                        |
| 🛠️  | **Project picks**         | Portfolio projects chosen by **greedy weighted set-cover** over your gap list                                                                                 |
| 📈  | **Progress tracking**     | A Career Readiness Score with five auditable components, tracked over time and projected forward                                                              |
| 🔀  | **Plan diff**             | Change anything and see what moved: _“readiness +12, you moved into Entry-Job-Ready, plan 7 weeks shorter, Caching dropped out”_                              |
| 🔍  | **Job-fit analyser**      | Paste any real posting → apply / don’t-apply verdict, **seniority-aware** (an internship isn’t scored against a mid-level bar)                                |
| 🧾  | **Resume Lab**            | Keyword-screen simulation, **claim-risk cross-check** (_you list Docker, you scored 22_), and bullet rewrites forbidden from inventing achievements           |
| 🎙️  | **Interview prep + mock** | What a hiring loop for _your_ role actually tests, weighted by round, plus AI questions graded against a rubric                                               |
| 💬  | **Grounded mentor**       | Advice that can only cite your real numbers — with a toggle to read the exact grounding block                                                                 |
| 🔬  | **AI Inside**             | Every intelligence touchpoint, its layer, its technique, its fallback, and a live provider round-trip test                                                    |

---

## 📸 Screenshots

<div align="center">

**Dashboard** — the journey strip, readiness breakdown, and this week’s plan
![Dashboard](docs/screenshots/dashboard.jpg)

**Career map** — fit × readiness, four quadrants, your target ringed in cyan
![Career map](docs/screenshots/career-map.jpg)

**Roadmap** — opens on _“Do this next”_; the narrative is one click away
![Roadmap](docs/screenshots/roadmap.jpg)

**Resume Lab** — the check only a product that tested you can run
![Resume Lab](docs/screenshots/resume-lab.jpg)

**AI Inside** — all 16 touchpoints, their layer, technique and fallback
![AI transparency](docs/screenshots/ai-transparency.jpg)

</div>

---

## 🧠 How the AI actually works — hybrid intelligence

> **The design rule:** maths that should be auditable is computed
> deterministically; judgement that genuinely needs a language model gets one.
> **A career recommendation you cannot audit is one you should not trust.**

<div align="center">

| Layer                | Count  | Role                                          |
| -------------------- | :----: | --------------------------------------------- |
| 🧮 **Deterministic** | **11** | Every score, match, gap, schedule and ranking |
| ✨ **Generative**    | **4**  | Things code genuinely cannot do               |
| 🔗 **Hybrid**        | **1**  | Grounded facts, model-written prose           |

</div>

All 16 are listed with technique and fallback on the in-app **`/ai`** page,
which also runs a live round-trip against your provider.

<details>
<summary><b>🧮 The deterministic layer — 9 algorithms, always available</b></summary>

<br/>

**1 · A hand-built semantic vector space** — `lib/ai/embed.ts`
No embedding API, no model download. Unigrams + bigrams + character 4-grams,
IDF-weighted against a corpus built from our own catalogue, signed-hashed into
384 dimensions and L2-normalised.

**2 · Two-pass evidence extraction** — `lib/ai/extract.ts`
A lexical pass over a 741-entry alias table, then a semantic pass that embeds
every unattributed sentence — so _“built a service processing 2M events through
a broker”_ surfaces **message-queues** with no keyword present. Proficiency
comes from **cue bands**: `architected / 3 years / in production` ≫ `built /
implemented` ≫ `used / coursework` ≫ `familiar with`.

**3 · Adaptive assessment, 2PL IRT** — `lib/ai/irt.ts`

```
P(correct | θ) = c + (1 − c) / (1 + e^(−a(θ − b)))
I(θ)           = a²(P − c)²(1 − P) / ((1 − c)²P)
```

Ability estimated by **EAP over a fixed grid with a normal prior** — stable with
very few items, unlike raw MLE which diverges to ±∞ on an all-correct run. Your
resume supplies the prior, so question one isn’t a coin flip.

**4 · Two-axis matching** — `lib/ai/match.ts`
_Fit_ (interest alignment weighted by **tag rarity**, skill transfer, market,
stage suitability) and _readiness_ (weighted attainment, proportional blocker
penalty) are scored **separately**. Quadrant boundaries adapt to each student’s
own distribution.

**5 · Return-on-hours gap ranking** — `lib/ai/gap.ts`

```
priority = importance^1.6 × deficit × demand × unlock-factor × discipline
           ───────────────────────────────────────────────────────────────
                            log₂(2 + hours/22)
```

**6 · The planner** — `lib/ai/planner.ts`
Kahn topological sort over the prerequisite DAG → **precedence-constrained
greedy knapsack** with unlock-aware scheduling scores, partial-progress
allocation, and a per-skill cap so short horizons spread across skills.
35% of every week is reserved for building, not consuming.

**7 · Greedy weighted set-cover** — project selection: the fewest projects
covering the most gap-priority mass per hour.

**8 · Adaptive forced-choice discovery** — `lib/ai/discover.ts`
Pair selection combines discrimination among the leading roles with an
exploration bonus on dimensions we know least about.

**9 · Resume claim-risk cross-check** — `lib/ai/resume.ts`
A join between what the resume _claims_ and what the assessment _proved_. No
standalone resume tool can run this, because none of them tested you.

</details>

<details>
<summary><b>✨ The generative layer — what code genuinely cannot do</b></summary>

<br/>

**🌟 Open-world role synthesis** — `lib/ai/synthesize.ts`
Type _“ML engineer for climate and satellite data”_ and the model synthesises a
**new node for the knowledge graph**: a role with a weighted requirement vector
drawn from our 145-skill taxonomy. Every downstream number is then computed by
the **same deterministic engine** used for built-in roles.
**The AI proposes; the engine reasons.**
Generated structure is never trusted — skill ids are validated, weights
clamped, and a mostly-hallucinated response is rejected.

**🎙️ AI mock interview** — `lib/ai/interview.ts`
Questions written from your verified strengths, your critical gaps and your own
roadmap projects, each with a one-line justification for why _you_ are being
asked it. Answers graded against a four-part rubric with a model answer.

**🧾 Resume bullet rewriting** — `lib/ai/resume.ts`
Outcome-first rewrites under a hard rule: **never invent an achievement.** Where
a number is missing it returns a bracketed placeholder naming what to measure.

**💬 Grounded mentor** — `lib/ai/mentor.ts`
A grounding block is assembled from the engine, then the model rewrites the
engine’s own draft under a strict no-invented-numbers rule. **The mentor UI has
a toggle that shows you the raw block.**

</details>

### Without an API key, nothing breaks

| Generative feature  | Deterministic fallback                                               |
| ------------------- | -------------------------------------------------------------------- |
| Role synthesis      | Vector-space blend of the nearest known roles                        |
| Interview questions | Curated bank selected by the same profile signals                    |
| Answer grading      | Heuristic rubric: structure, quantification, ownership verbs, filler |
| Resume rewriting    | Rule-based: verb replacement, ownership voice, placeholders          |
| Mentor              | Embedding-based intent router answering from the engine              |

Every fallback is **labelled in the UI**. Scores, matches, gaps, roadmaps and
project selection are identical either way.

---

## 📐 Calibrated against the brief’s own examples

The three worked examples in the problem statement are wired in as **one-click
presets** on the dashboard. Building them found four real bugs:

| 🐛 Problem found                                                                                           | ✅ Fix                                                                                                                                 |
| ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| A 2nd-year with Python + maths + AI interest scored **12%** for ML Engineer                                | Split fit from readiness. Same student now reads **fit 74 / readiness 7, “build toward”**                                              |
| Example 2 reported **“no existing skills”** for a student with HTML/CSS/JS                                 | Partial credit + an _existing foundation_ panel, which the brief explicitly expects                                                    |
| **React fell outside the top 8** gaps for a Full Stack target, while _Ownership & Initiative_ outranked it | Super-linear importance, gentler cost damping, professional skills down-weighted. All five brief-expected skills now land in the top 6 |
| A 12-week request returned a **34-week plan**                                                              | Horizon honoured; overflow deferred **by name**                                                                                        |

Also fixed along the way: students were told to learn _Programming Fundamentals_
from zero despite knowing JavaScript (**implied prerequisite credit** now
propagates down the DAG), and “121 weeks to go” was replaced with **readiness
stages** — Explorer → Foundation → Internship-Ready → Entry-Ready → Competitive.

---

## 🏗 Architecture

```
┌──────────────────────── Next.js 15 App Router ────────────────────────┐
│  UI (React 19, Tailwind v4, Recharts)                                  │
│   /discover /onboarding /assessment /careers /roadmap /dashboard       │
│   /resume /jd-fit /interview /mentor /ai                               │
│                     GET /api/state  ← one call returns everything      │
│  ┌────────────────────────────▼────────────────────────────────────┐   │
│  │                    DETERMINISTIC ENGINE                          │   │
│  │  embed → extract → profile (evidence fusion + prereq credit)     │   │
│  │  irt ─────────────────────▶   │                                  │   │
│  │  github ──────────────────▶   ▼                                  │   │
│  │   discover ─▶  match → gap → stages → planner → diff             │   │
│  │               resume · prep · jdfit · readiness                  │   │
│  └────────────────────────────┬────────────────────────────────────┘   │
│                    mentor · synthesize · interview                     │
│          llm.ts ──────────────┴──▶ Gemini / Anthropic / OpenAI /       │
│                                    Ollama   (optional)                 │
│  Storage: node:sqlite, or a JSON file on older Node. No native addon.  │
└────────────────────────────────────────────────────────────────────────┘
```

**11 pages · 21 API routes.**

### Knowledge base (hand-authored, `src/lib/data/`)

| File             | Contents                                                           |
| ---------------- | ------------------------------------------------------------------ |
| `skills.ts`      | **145 skills**, 170 prerequisite edges, 741 alias entries          |
| `roles.ts`       | **24 roles**, 323 weighted requirement entries, India salary bands |
| `questions.ts`   | **199 IRT-calibrated items** across 76 skills                      |
| `projects.ts`    | **36 portfolio projects** with explicit skill-coverage sets        |
| `resources.ts`   | **116 curated resources**, free-first                              |
| `scenarios.ts`   | The brief’s three worked examples as runnable presets              |
| `touchpoints.ts` | The 16 AI touchpoints — single source of truth for `/ai`           |

`GET /api/counts` runs a **referential-integrity audit** over all of it.

---

## 🚀 Getting started

```bash
# clone this repository, then:
cd margdarshak
npm install
npm run dev
```

Open **http://localhost:3000** → click **“Load demo student”** in the sidebar.

> **No `.env`, no database setup, no signup, and no build toolchain.** There are
> no native addons in the dependency tree, so `npm install` is pure JavaScript
> on every platform and every Node version from 18 up.

Storage uses Node’s built-in `node:sqlite` where available (Node 22.5+) and
transparently falls back to a JSON file store otherwise. `/ai` reports which one
you got. This replaced `better-sqlite3`, which required a C++ compiler on any
Node version it hadn’t shipped prebuilt binaries for.

### Optional — enable the generative layer

```bash
cp .env.example .env.local
# add ONE line:
GOOGLE_API_KEY=...     # free, no card: https://aistudio.google.com → "Get API key"
```

The sidebar badge flips from `Deterministic` to the detected provider, and
**`/ai`** runs a live round-trip test. Anthropic, OpenAI and local Ollama are
also supported via a single env var.

> The adapter **auto-discovers the model** from the provider’s live model list,
> because Gemini ids churn faster than any hardcoded default survives
> (`gemini-2.5-flash` now 404s for new keys). It disables the thinking budget,
> retries transient 429/503s, and fails over to the next preferred model.

### Deploy

```bash
docker build -t margdarshak . && docker run -p 3000:3000 -v md-data:/data margdarshak
```

Or push to GitHub and point **Render → New → Blueprint** at the repo
(`render.yaml` included, with a persistent disk).

### Rename the product

```bash
node scripts/rename.mjs <NewName>
```

---

## 🧪 Verifying it works

```bash
npm run typecheck                 # TypeScript strict, zero errors
npm run build                     # production build
curl localhost:3000/api/counts    # knowledge-base integrity audit
```

The **demo seed is not fake data**: `/api/demo` feeds a realistic resume through
the _real_ extraction pipeline and simulates the adaptive assessment against the
_real_ IRT model using fixed latent abilities and a seeded PRNG. Everything the
demo shows comes out of the same code path a live user hits.

Every page is verified in a real headless browser: all pages render with an
AI-synthesised role present, **zero JS errors**, **zero horizontal overflow at 390px**.

---

## 🔌 AI tools, APIs and services used

_Declared in full, as the submission guidelines require. Also rendered live at **`/ai`**._

| Service                                                          | Used for                                                                            | Required? |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------- | :-------: |
| **Google Gemini API** (`gemini-3.5-flash`, auto-resolved)        | Role synthesis, interview questions, answer grading, resume rewriting, mentor prose | Optional  |
| Anthropic / OpenAI / Ollama                                      | Same, as alternative providers                                                      | Optional  |
| **GitHub REST API**                                              | Public repo metadata → skill evidence                                               | Optional  |
| **unpdf** (pdf.js)                                               | Resume PDF text extraction, server-side                                             |  Bundled  |
| **Node built-in SQLite**                                         | Anonymous session storage                                                           | Built in  |
| Next.js · React · Tailwind v4 · Recharts · lucide-react · marked | Framework and UI                                                                    |  Bundled  |

No training data is collected. No profile is shared with any third party beyond
the single model call a generative feature requires. Remove the key and **no
external AI service is contacted at all**.

---

## 🎯 Mapping to the evaluation criteria

| Criterion                                  | Weight | Where to look                                                                                                                                                                                                                                   |
| ------------------------------------------ | :----: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Problem Understanding & Relevance**      |  15%   | All 8 deliverables implemented. The brief’s three examples are runnable presets shown beside their expected output — and they drove four real engine fixes. Navigation mirrors the brief’s own three questions                                  |
| **Product Functionality & Implementation** |  25%   | Eleven working surfaces, raw resume text → exportable week-by-week plan. Strict TypeScript, clean production build, integrity-audited data                                                                                                      |
| **AI Integration & Effectiveness**         |  20%   | 16 mapped touchpoints — 11 deterministic, 4 generative, 1 hybrid — each justified on `/ai` with technique and labelled fallback, plus a live provider probe                                                                                     |
| **UI/UX**                                  |  15%   | One-click demo, journey-grouped navigation, Fit × Readiness map, live recomputation on every slider, keyboard-driven assessment, explainability surfaced rather than hidden, responsive to 390px                                                |
| **Innovation & Originality**               |  10%   | Open-world role synthesis · two-axis career map · adaptive forced-choice discovery · resume claim-risk cross-check · return-on-hours ranking · set-cover project selection · visible plan diffing · a JD analyser that tells you _not_ to apply |
| **Working Demonstration**                  |  15%   | Video linked at the top; `DEMO_SCRIPT.md` is the shot-by-shot script                                                                                                                                                                            |

---

## ⚠️ Limitations, stated up front

- **Salary and demand figures are a seeded 2025-26 India reference dataset**, not a live market feed. Labelled as such everywhere they appear.
- **The item bank covers 76 of the 145 skills.** The rest can be extracted and planned for, just not quiz-verified.
- **Resume parsing is heuristic.** Strong on conventional Indian student resumes; will miss things in heavily designed two-column PDFs.
- **Synthesised roles are model output.** Validated against our taxonomy and clamped, but their salary and demand figures are a model’s estimate, and the UI says so.
- **Discovery infers preference, not aptitude.** Ten forced choices can narrow a field; they cannot decide a career. The UI reports its own confidence.
- **Anonymous sessions.** A cookie identifies you; clearing it starts you fresh.

---

<div align="center">

### **MargDarshak AI**

_because “study harder” was never the advice anyone needed._

<br/>

![Made in India](https://img.shields.io/badge/Made%20in-India-FF9933?style=flat-square)
![MIT](https://img.shields.io/badge/License-MIT-22d3ee?style=flat-square)

</div>
