<div align="center">

# MargDarshak AI

### **मार्गदर्शक** — Hindi for *“the one who shows the way”.*

### An AI-powered career development platform that turns career confusion into a target you can defend.

**Submission for the UnsaidTalks “Build Your Career AI” Hackathon — 29 Nov 2026**

`Next.js 15` · `React 19` · `TypeScript (strict)` · `Google Gemini` · `Zero native dependencies` · `Works with zero API keys`

</div>

---

## 🎥 Working demonstration video

> ### ▶️ **[ADD YOUR GOOGLE DRIVE LINK HERE]**
>
> _Screen recording of the live, working project._

<!--
  SUBMISSION REQUIREMENT — replace the line above before submitting.
  The brief asks specifically for a Google Drive link in the README.
  Make sure the Drive file is set to "Anyone with the link can view".
-->

**Live deployment:** `[ADD YOUR HOSTED URL HERE, OR DELETE THIS LINE]`

---

## The problem, stated honestly

Students are not short of career advice. They are drowning in it — roadmaps on
YouTube, “top 10 skills” threads, seniors with contradictory opinions, and a
placement season that arrives faster than the advice can be acted on.

What they actually lack is three things:

1. **An honest measurement of where they stand.** Self-rating is the least
   reliable signal in career tooling. Students under-rate what they can do and
   badly over-rate what they have only watched a tutorial about.
2. **A target they can defend.** “Become a Data Scientist” is a wish.
   “You’re a 76% fit but only 7% ready; 12 weeks gets you to Foundation” is a plan.
3. **An ordering.** Most roadmaps are flat lists. Real skills have
   prerequisites, and studying them out of order is the single biggest source
   of wasted student hours.

**Career confusion is a measurement problem, not a motivation problem.**
Everything here is built on that premise.

---

## What it does

| Surface | What it gives the student |
|---|---|
| **Guided discovery** 🌟 | For “Career Goal: Not sure” — forced choices between *pairs of real work*, adaptively selected, inferring your interests from behaviour rather than self-labelling |
| **Onboarding** | Resume (PDF/text) + public GitHub → skill signals **with quoted evidence** and a confidence per skill |
| **Adaptive assessment** | Real 2-parameter-logistic IRT test. Each question chosen by maximum Fisher information at your current ability estimate. Converges in ~12 min |
| **Career discovery** | 24 roles plotted on a **Fit × Readiness map** with four honest quadrants. Being early is not the same as being wrong |
| **Open-world roles** 🌟 | Describe *any* career — AI generates a brand-new role profile with a validated requirement vector, and the deterministic engine scores you against it |
| **Skill-gap analysis** | Gaps ranked by **return on hours**, split technical vs professional, with prerequisite blockers named |
| **Learning roadmap** | Prerequisite-correct plan that **fits the weeks you actually have**, with what’s deferred stated explicitly |
| **Project recommendations** | Portfolio projects chosen by **greedy weighted set-cover** over your gap list |
| **Progress tracking** | Career Readiness Score with 5 auditable components, tracked over time and projected forward |
| **Plan diff** 🌟 | Change anything and see exactly what moved: *“readiness +12, you moved into Entry-Job-Ready, plan 7 weeks shorter, Caching dropped out”* |
| **Job-fit analyser** | Paste any real posting → apply / don’t-apply verdict with the must-have gaps that would bin your resume |
| **AI mock interview** | Questions generated from *your* verified strengths, gaps and roadmap projects, then answers graded against a rubric |
| **Grounded mentor** | Advice that can only cite your real numbers — with a toggle to read the exact grounding block |
| **AI Inside page** | Every intelligence touchpoint, its layer, its technique, its fallback, plus a live provider round-trip test |

---

## 🧠 How the AI actually works — hybrid intelligence

> **The design rule:** maths that should be auditable is computed
> deterministically; judgement that genuinely needs a language model gets one.
> A career recommendation you cannot audit is one you should not trust.

### Deterministic layer — always available

**1 · A hand-built semantic vector space** — `lib/ai/embed.ts`
No embedding API, no model download. Unigrams + bigrams + character 4-grams,
IDF-weighted against a corpus built from our own catalogue, signed-hashed into
384 dimensions and L2-normalised.

**2 · Two-pass evidence extraction** — `lib/ai/extract.ts`
A lexical pass over a 699-entry alias table (high precision, gives us the quote
to show you), then a semantic pass that embeds every unattributed sentence — so
*“built a service processing 2M events through a broker”* surfaces
**message-queues** with no keyword present. Proficiency comes from **cue bands**:
`architected / 3 years / in production` ≫ `built / implemented` ≫ `used /
coursework` ≫ `familiar with`.

**3 · Adaptive assessment, 2PL IRT** — `lib/ai/irt.ts`
```
P(correct | θ) = c + (1 − c) / (1 + e^(−a(θ − b)))
I(θ)           = a²(P − c)²(1 − P) / ((1 − c)²P)
```
Ability estimated by **EAP over a fixed grid with a normal prior** — stable with
very few items, unlike raw MLE which diverges to ±∞ on an all-correct run. Your
resume supplies the prior, so question one isn’t a coin flip. Final levels are a
**precision-weighted blend** of quiz and prior evidence.

**4 · Two-axis matching** — `lib/ai/match.ts`
*Fit* (interest alignment weighted by **tag rarity**, skill transfer, market,
stage suitability) and *readiness* (weighted attainment, proportional blocker
penalty) are scored **separately**. Quadrant boundaries adapt to each student’s
own distribution.

**5 · Return-on-hours gap ranking** — `lib/ai/gap.ts`
```
priority = importance^1.6 × deficit × demand × unlock-factor × discipline
           ───────────────────────────────────────────────────────────────
                            log₂(2 + hours/22)
```
`unlock-factor` promotes a skill that gates three other requirements even when
its own weight is moderate.

**6 · The planner** — `lib/ai/planner.ts`
Kahn topological sort over the prerequisite DAG → **precedence-constrained
greedy knapsack** with unlock-aware scheduling scores, partial-progress
allocation, and a per-skill cap so short horizons spread across skills instead
of maxing one out. 35% of every week is reserved for building, not consuming.

**7 · Greedy weighted set-cover** — project selection, fewest projects covering
the most gap-priority mass per hour.

**8 · Adaptive forced-choice discovery** — `lib/ai/discover.ts`
Pair selection combines discrimination among the leading roles with an
exploration bonus on dimensions we know least about. Pure discrimination kept
re-probing what it already understood; a student who'd have loved AI work was
never once asked about it.

**9 · Resume claim-risk cross-check** — `lib/ai/resume.ts`
A join between what the resume claims and what the assessment proved. No
standalone resume tool can run this, because none of them tested you.

### Generative layer — 3 things code genuinely cannot do

**🌟 Open-world role synthesis** — `lib/ai/synthesize.ts`
Type *“ML engineer for climate and satellite data”* and the model synthesises a
**new node for the knowledge graph**: a role with a weighted requirement vector
drawn from our 145-skill taxonomy, plus market context. Then every downstream
number is computed by the **same deterministic engine** used for built-in roles.
**The AI proposes; the engine reasons.**

Generated structure is never trusted: every skill id is validated against the
taxonomy, weights and targets are clamped, and a response that mostly
hallucinated ids is rejected in favour of a vector-space fallback.

**AI mock interview** — `lib/ai/interview.ts`
Questions written from your verified strengths, your critical gaps and your own
roadmap projects, each with a one-line justification for why *you* are being
asked it. Answers graded against a four-part rubric with a model answer.

**Resume bullet rewriting** — `lib/ai/resume.ts`
Outcome-first rewrites under a hard rule: never invent an achievement. Where a
number is missing it returns a bracketed placeholder naming what to measure.
Inflating a student's resume is how you get them caught in the room.

**Grounded mentor** — `lib/ai/mentor.ts`
A grounding block is assembled from the engine, then the model rewrites the
engine’s own draft under a strict no-invented-numbers rule. **The mentor UI has
a toggle that shows you the raw block.**

### Without an API key, nothing breaks

| Generative feature | Deterministic fallback |
|---|---|
| Role synthesis | Vector-space blend of the nearest known roles |
| Resume rewriting | Rule-based: verb replacement, ownership voice, placeholder insertion |
| Interview questions | Curated bank selected by the same profile signals |
| Answer grading | Heuristic rubric: structure cues, quantification, ownership verbs, filler density |
| Mentor | Embedding-based intent router answering from the engine |

Every fallback is **labelled in the UI**. Scores, matches, gaps, roadmaps and
project selection are identical either way.

---

## 📐 Calibrated against the brief’s own examples

The three worked examples in the problem statement are wired in as **one-click
presets** (on the dashboard). Building them found four real bugs:

| Problem found | Fix |
|---|---|
| A 2nd-year with Python + maths + AI interest scored **12%** for ML Engineer | Split fit from readiness. Same student now reads **fit 74 / readiness 7, “build toward”** |
| Example 2 reported **“no existing skills”** for a student with HTML/CSS/JS | Partial credit + an *existing foundation* panel, which the brief explicitly expects |
| **React fell outside the top 8** gaps for a Full Stack target, behind cheap wins, while *Ownership & Initiative* outranked it | Super-linear importance, gentler cost damping, professional skills down-weighted. All five brief-expected skills now land in the top 6 |
| A 12-week request returned a **34-week plan** | Horizon is now honoured; overflow is deferred **by name** |

Also fixed along the way: students were being told to learn *Programming
Fundamentals* from zero despite knowing JavaScript (**implied prerequisite
credit** now propagates down the DAG), and “121 weeks to go” was replaced with
**readiness stages** — Explorer → Foundation → Internship-Ready → Entry-Ready →
Competitive — so a 12-week plan reports what it actually achieves.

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
│  │   discover ─▶  match → gap → stages → planner → diff                 │
│  │            resume · prep · jdfit · readiness                        │   │
│  │                     └──▶ readiness   jdfit                       │   │
│  └────────────────────────────┬────────────────────────────────────┘   │
│                    mentor · synthesize · interview                     │
│                               │                                        │
│          llm.ts ──────────────┴──▶ Gemini / Anthropic / OpenAI /       │
│                                    Ollama   (optional)                 │
│  Storage: node:sqlite, or a JSON file on older Node. No native addon.  │
└────────────────────────────────────────────────────────────────────────┘
```

### Knowledge base (hand-authored, `src/lib/data/`)
| File | Contents |
|---|---|
| `skills.ts` | **145 skills**, 170 prerequisite edges, 741 alias entries |
| `roles.ts` | **24 roles**, 323 weighted requirement entries, India salary bands |
| `questions.ts` | **199 IRT-calibrated items** across 76 skills |
| `projects.ts` | **36 portfolio projects** with explicit skill-coverage sets |
| `resources.ts` | **116 curated resources**, free-first |
| `scenarios.ts` | The brief’s three worked examples as runnable presets |

`GET /api/counts` runs a **referential-integrity audit** over all of it.

---

## 🚀 Getting started

```bash
git clone <this-repo>
cd margdarshak
npm install
npm run dev
```

Open **http://localhost:3000** → click **“Load demo student”** in the sidebar.

No `.env`, no database setup, no signup, **and no build toolchain** — there are
no native addons in the dependency tree, so `npm install` is pure JavaScript on
every platform and every Node version from 18 up.

> Storage uses Node's built-in `node:sqlite` where available (Node 22.5+) and
> transparently falls back to a JSON file store otherwise. `/ai` reports which
> one you got. This replaced `better-sqlite3`, which required a C++ compiler on
> any Node version it hadn't shipped prebuilt binaries for — an install wall
> for a feature nobody is grading.

### Turning the generative layer on (optional)

```bash
cp .env.example .env.local
# add ONE line:
GOOGLE_API_KEY=...        # free, no card: https://aistudio.google.com → "Get API key"
npm run dev
```

The sidebar badge flips from `Deterministic` to `google`, and
**/ai** will run a live round-trip test. Anthropic, OpenAI and local Ollama are
also supported via a single env var.

> The adapter **auto-discovers the model** from the provider’s live model list,
> because Gemini ids churn faster than any hardcoded default survives
> (`gemini-2.5-flash` now 404s for new keys). It also disables the thinking
> budget — the `-latest` aliases otherwise spend the entire output allowance
> reasoning and time out.

### Deploying

```bash
docker build -t margdarshak . && docker run -p 3000:3000 -v margdarshak-data:/data margdarshak
```
Or push to GitHub and point **Render → New → Blueprint** at the repo
(`render.yaml` is included, with a persistent disk for SQLite).

---

## 🧪 Verifying it works

```bash
npm run typecheck   # TypeScript strict, zero errors
npm run build       # production build
curl localhost:3000/api/counts   # knowledge-base integrity audit
```

The **demo seed is not fake data**: `/api/demo` feeds a realistic resume through
the *real* extraction pipeline and simulates the adaptive assessment against the
*real* IRT model using fixed latent abilities and a seeded PRNG. Everything the
demo shows comes out of the same code path a live user hits.

---

## 🔌 AI tools, APIs and services used

_Declared in full, as the submission guidelines require. Also rendered live at **/ai**._

| Service | Used for | Required? |
|---|---|---|
| **Google Gemini API** (`gemini-3.5-flash`, auto-resolved) | Role synthesis, interview question generation, answer grading, mentor prose | **Optional** |
| Anthropic / OpenAI / Ollama | Same, as alternative providers | Optional |
| **GitHub REST API** | Public repo metadata → skill evidence | Optional, unauthenticated |
| **unpdf** (pdf.js) | Resume PDF text extraction, server-side | Bundled |
| **Node built-in SQLite** (`node:sqlite`) | Anonymous session storage | Built into Node — no addon, no compiler. Falls back to a JSON file store on older Node |
| Next.js, React, Tailwind v4, Recharts, lucide-react, marked | Application framework and UI | Bundled |

No training data is collected. No profile is shared with any third party beyond
the single model call a generative feature requires. Remove the key and no
external AI service is contacted at all.

---

## 🎯 Mapping to the evaluation criteria

| Criterion | Weight | Where to look |
|---|---|---|
| **Problem Understanding & Relevance** | 15% | All 8 deliverables implemented. The brief’s three examples are runnable presets, shown side by side with their expected output — and they drove four real engine fixes |
| **Product Functionality & Implementation** | 25% | Nine working surfaces, raw resume text → exportable week-by-week plan. Strict TypeScript, clean production build, integrity-audited data |
| **AI Integration & Effectiveness** | 20% | 16 mapped touchpoints — 11 deterministic, 4 generative, 1 hybrid — each justified on **/ai** with its technique and its labelled fallback, plus a live provider probe |
| **UI/UX** | 15% | One-click demo, Fit × Readiness map, live recomputation on every slider, keyboard-driven assessment, explainability surfaced rather than hidden |
| **Innovation & Originality** | 10% | Open-world role synthesis · two-axis career map · adaptive forced-choice discovery · resume claim-risk cross-check · return-on-hours ranking · set-cover project selection · visible plan diffing · a JD analyser that tells you *not* to apply |
| **Working Demonstration** | 15% | Video linked at the top; `DEMO_SCRIPT.md` is the shot-by-shot script |

---

## ⚠️ Limitations, stated up front

* **Salary and demand figures are a seeded 2025-26 India reference dataset**, not
  a live market feed. Labelled as such everywhere they appear.
* **The item bank covers 76 of the 145 skills.** The rest can be extracted and
  planned for, just not quiz-verified.
* **Resume parsing is heuristic.** Strong on conventional Indian student
  resumes; will miss things in heavily designed two-column PDFs.
* **Synthesised roles are model output.** Validated against our taxonomy and
  clamped, but the salary and demand figures in them are a model’s estimate and
  the UI says so.
* **Discovery infers preference, not aptitude.** Ten forced choices can narrow a
  field; they cannot decide a career. The UI says so, and reports its own
  confidence.
* **Anonymous sessions.** A cookie identifies you; clearing it starts you fresh.
  Deliberate for a hackathon build.

---

<div align="center">

**MargDarshak AI** — because “study harder” was never the advice anyone needed.

</div>
