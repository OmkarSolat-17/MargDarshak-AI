# 3-minute demo recording script

> Record at **1920×1080**, browser zoom **100%**, dark mode. Close other tabs.
> Before you hit record: `npm run dev`, open `http://localhost:3000`, click
> **Reset my data** in the sidebar so you start clean.

Total target: **2:45–3:10**. Don't rush the roadmap section — it's the strongest part.

---

### 0:00 – 0:20 · The problem (landing page)

> "Students aren't short of career advice — they're drowning in it. What they
> don't have is an honest measurement of where they stand, a target they can
> defend, and a plan in the right order.
>
> Trajectory treats career confusion as a measurement problem. And it runs
> completely offline — no API key anywhere in this demo."

*Scroll slowly past the hero to the "Six real algorithms" grid, then stop.*

---

### 0:20 – 0:50 · Evidence ingestion (Onboarding)

*Click **Build my profile** → **Use a sample** (or paste your own resume).*

> "It reads a resume the way a recruiter does. Not keyword matching — it scores
> *claim strength*. 'Built six React components used daily by forty staff' is
> weighted far above 'familiar with React'."

*Point at the extraction report — specifically a card tagged `semantic`.*

> "These purple ones had **no keyword match at all**. They were found by
> embedding the sentence into a vector space built from our own skill graph.
> And every skill shows the exact line it came from."

*Type a GitHub username, hit the button, show the language breakdown + signals.*

---

### 0:50 – 1:25 · Adaptive assessment

*Skip to **Assessment** → Start.*

> "Self-report is the least reliable signal in career tools. So this is a real
> psychometric test — two-parameter IRT. Watch the top strip."

*Answer 3–4 questions. Deliberately get one **right** that's hard.*

> "Ability estimate, standard error, and the information value of the question
> it just chose. It picks each next item to learn the most about you at your
> current estimate — get one right, difficulty climbs; miss one, it backs off.
> It stops per-skill once the error is small enough."

*Jump to the results screen (or load the demo student to save time).*

> "Notice this: assessment says **this** — self-report said **that**. That delta
> is the entire point."

---

### 1:25 – 1:50 · Explainable matching (Careers → role page)

*Sidebar → **Load demo student** → **Careers**.*

> "Twenty-four roles scored against her. Skill fit 60, interest fit 25, market
> reality 15 — and a penalty for hard blockers, so you can't 'match' a backend
> role with no SQL."

*Open **Backend Engineer** → scroll to "Anatomy of the score".*

> "Every point is traceable. These skills are clearing the bar and contributing
> this many points. These are holding her back. She can argue with this
> recommendation — that's deliberate."

*Click the compare icon on an adjacent role.*

> "And pivots are priced in hours, not vibes."

---

### 1:50 – 2:30 · The roadmap (the centrepiece)

*Go to **Roadmap**.*

> "Here's what most tools get wrong. This isn't a list — it's a topological sort
> over a 145-skill prerequisite graph. You'll never be told to learn Kubernetes
> before Docker."

*Point at the Critical path strip. Then expand Phase 1.*

> "Gaps are ranked by **return on hours**, not by size — importance × deficit ×
> market demand ÷ learning cost. And the projects aren't picked by vibe: it's a
> greedy set-cover, so these four together exercise the maximum share of her gap
> list instead of proving the same thing four times."

*Now the money shot — drag the **hours per week** slider from 12 to 25.*

> "Change the constraint and the entire plan recomputes — phases, weeks,
> projects, deferred items, all of it."

*Tick two tasks. Point at the readiness ring in the header moving.*

*Click **Export Markdown** and show the downloaded file briefly.*

---

### 2:30 – 2:50 · Job fit

*Go to **Job Fit** → **Use a sample posting** → Analyse.*

> "Paste any real posting. It weights requirements by where they sit — must-have
> outranks nice-to-have — and gives an honest verdict. Here it says **not yet**,
> and tells her the two must-haves that would bin her resume, plus the quick wins
> under 25 hours. A tool that never says 'don't apply' isn't helping anyone."

---

### 2:50 – 3:05 · Grounded mentor + close

*Go to **Mentor** → click the **Grounding** eye icon.*

> "And the mentor can only talk about her actual data. This is the exact block
> it's given — you can read it. With no API key it answers straight from the
> engine. With a key, a model rewrites the same grounded facts and is told never
> to invent a number."

*Ask: "Should I switch to data analytics?" Let it answer.*

> "Deterministic core, optional LLM. Every score has a formula behind it.
> That's Trajectory."

---

## Things to make sure appear on screen

- [ ] A `semantic` tag in the extraction report
- [ ] The live θ / SE / info strip during the assessment
- [ ] "Anatomy of the score" with per-skill contributions
- [ ] The critical-path chain on the roadmap
- [ ] The hours-per-week slider causing a visible replan
- [ ] The Markdown export
- [ ] A **not-yet** verdict on Job Fit
- [ ] The raw grounding block in the mentor
- [ ] The `Deterministic · no key needed` badge in the sidebar

## If you have 60 seconds, not 3 minutes

Load demo student → Roadmap (slider replan) → Job Fit (sample) → Mentor (grounding toggle). That's the whole thesis.
