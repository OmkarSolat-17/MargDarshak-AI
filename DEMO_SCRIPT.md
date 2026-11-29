# Demo recording script — 3 minutes

> The brief weights **Working Demonstration at 15%** — equal to UI/UX. Treat
> the recording as a deliverable, not an afterthought.

**Before you hit record**

- [ ] `.env.local` has `GOOGLE_API_KEY` set — the AI features **must** be live on camera
- [ ] `npm run dev`, open `http://localhost:3000`
- [ ] Click **Reset my data** in the sidebar
- [ ] Browser at 100% zoom, 1920×1080, other tabs closed
- [ ] Next's floating **N** dev badge sits bottom-left in dev mode. It is harmless —
      ignore it, or run `npm run build && npm start` to record against the
      production build where it never appears
- [ ] Do one silent dry run — the synthesis call takes ~5s and you want to talk through it, not wait in silence

---

### 0:00 – 0:18 · The thesis (landing page)

> "Students aren't short of career advice — they're drowning in it. What they
> don't have is an honest measurement of where they stand, a target they can
> defend, and a plan in the right order.
>
> MargDarshak treats career confusion as a measurement problem. Seven
> deterministic algorithms do the maths. Generative AI does the three things
> maths can't."

*Scroll to the "Six real algorithms" grid, pause 2 seconds, move on.*

---

### 0:18 – 0:40 · You read their brief (Dashboard → Scenario Runner)

*Go to **Dashboard**. The scenario runner is right there on the empty state.
Click **Example 2**.*

> "These are the three worked examples printed in the problem statement, run
> through the real pipeline. Input on the left, what the brief expected in the
> middle, what we produced on the right.
>
> Building these found four real bugs in our own engine — including one where a
> perfect-fit second-year scored 12%. All four are fixed, and these presets keep
> them fixed."

**This is the single highest-value 20 seconds in the video. Do not skip it.**

---

### 0:40 – 0:55 · "I don't know what I want" (Discover)

*Sidebar → **Discover**. Click through three or four pairs.*

> "Their first example has a student whose career goal is literally 'not sure'.
> Checkboxes don't help someone who's never seen what these jobs look like on a
> Tuesday — so we show pairs of real work and infer preference from behaviour.
> Each pair is picked to best separate the careers still in contention, and
> you can see the leaderboard moving underneath."

*Point at "Genuinely no preference — skip this one".*

> "And indifference is recorded as indifference, not forced into a signal."

---

### 0:55 – 1:15 · Evidence, not self-report (Import Evidence)

*Sidebar → **Load demo student** (faster than typing). Then sidebar → **Import Evidence**
(under “Where I stand”) and click **Use a sample** so the extraction report renders.*

> "It reads a resume the way a recruiter does — it scores *claim strength*.
> 'Built six React components used daily by forty staff' weighs far more than
> 'familiar with React'."

*Point at a card tagged `semantic`.*

> "These had **no keyword match at all**. They were found by embedding the
> sentence into a vector space built from our own skill graph. And every skill
> shows the exact line it came from."

---

### 1:15 – 1:30 · The assessment

*Go to **Assessment** → Start. Answer two or three.*

> "Self-report is the least reliable signal in career tools, so this is a real
> psychometric test — two-parameter IRT. Watch the strip: ability estimate,
> standard error, and the information value of the question it just picked. Get
> one right and difficulty climbs; miss one and it backs off."

*Don't finish all of them — jump on.*

---

### 1:25 – 1:50 · Fit × Readiness (Careers)

*Go to **Careers**. The quadrant map is the hero.*

> "Here's the fix for that 12% bug. A role can be exactly right for you and
> still be far away — so we score **fit** and **readiness** separately.
>
> Pursue now. Build toward. Closer than it's suited. Not for you. One glance
> answers 'where do I belong'."

*Click a point to open a role → scroll to **Anatomy of the fit score** and the
**stage ladder**.*

> "Every point is traceable. And you don't arrive all at once — each stage
> unlocks a different kind of opportunity."

---

### 1:50 – 2:15 · 🌟 Open-world role synthesis (the moment)

*Back on **Careers**, scroll to the synthesiser. Click the example chip
**"ML engineer for climate and satellite data"**.*

> "Every career tool ships a fixed list. If your ambition isn't in the dropdown,
> you're told it doesn't exist.
>
> So generative AI builds a **new node in the knowledge graph** — a real role
> with a weighted requirement vector drawn from our 145-skill taxonomy…"

*Result lands (~5s). Point at the requirement vector.*

> "…every skill id validated against our taxonomy, nothing hallucinated. And
> then the **same deterministic engine** scores her against it — fit, readiness,
> gaps, roadmap, projects.
>
> **The AI proposes. The engine reasons.**"

---

### 2:15 – 2:40 · The roadmap and the plan diff

*Go to **Roadmap**.*

> "Not a list — a topological sort over a 145-skill prerequisite graph. You'll
> never be told to learn Kubernetes before Docker. Gaps are ranked by return on
> hours, and the projects are picked by greedy set-cover.
>
> And it tells you what your horizon actually buys you, then names what it
> can't fit instead of quietly promising everything."

*Now the money shot — drag **hours per week** from 12 to 25.*

> "Change the constraint and watch."

*The **plan diff card** appears at the top.*

> "That's adaptability made visible. Readiness moved, the plan got shorter,
> System Design entered, a project was dropped because it's no longer the best
> coverage per hour."

---

### 2:35 – 2:48 · Resume Lab (the check nobody else can run)

*Sidebar → **Resume Lab** → **Use the one on file**.*

> "Generic resume tools can tell you a bullet is weak. They can't tell you
> you've listed Docker and scored 22 on it — because they never tested you.
> We hold both sides."

*Point at **silent wins**.*

> "Three skills she actually has and never wrote down. A recruiter search
> won't find her on those — cheapest fix in the product."

*Scroll to a rewrite with a `[X% — measure this]` placeholder.*

> "And the rewrites are forbidden from inventing achievements. Missing number?
> You get a placeholder telling you what to measure, not a fabricated metric."

---

### 2:48 – 2:58 · Mock interview

*Go to **Mock Interview** → Start. Let one question render.*

> "Questions generated from *her* verified strengths, *her* critical gaps and
> *her own* roadmap project — each one says why she's being asked it."

*Paste a deliberately weak answer and submit.*

> "And it grades honestly. Fifteen out of a hundred, with the exact rewrite
> instruction — not 'be more specific'."

---

### 2:58 – 3:10 · AI Inside + close

*Go to **AI Inside**. Click **Test round-trip**.*

> "Eleven intelligence touchpoints, each mapped to its layer, its technique and
> its fallback. Live provider test. Every third-party service declared.
>
> And here's the part I'd defend hardest: remove the API key and the scores, the
> matches, the gaps and the roadmap are **identical**. The model never decides a
> number.
>
> That's MargDarshak."

---

## Shot checklist

- [ ] Scenario runner showing brief-expected vs produced, side by side
- [ ] Discover: a pair choice + the live leaderboard shifting
- [ ] A `semantic` tag in the extraction report
- [ ] Live θ / SE / info strip during the assessment
- [ ] The Fit × Readiness quadrant map
- [ ] Role synthesis completing live, with the validated requirement vector
- [ ] Hours slider triggering the **plan diff** card
- [ ] Mock interview question showing its "why you're being asked this"
- [ ] A harsh grade with specific rewrite instructions
- [ ] Resume Lab silent wins + a bracketed placeholder in a rewrite
- [ ] `/ai` round-trip test going green

## 60-second cut, if you run out of time

Scenario runner → Careers quadrant map → role synthesis → hours slider + plan
diff → `/ai`. That's the whole thesis.

## After recording

1. Upload to Google Drive, set to **"Anyone with the link can view"**
2. Paste the link into the README placeholder at the top
3. Push, confirm the repo is **public**, submit the link on Unstop
