# Voiceover script — 10 clips, 3:29 total

Narration only. No stage directions, no "click here" — those live in
`DEMO_SCRIPT.md`. Each clip is a separate audio file so you can align it to the
matching screen action and leave natural gaps between them.

**How to use:** record the screen silently following `DEMO_SCRIPT.md`, then drop
these clips onto the timeline at the marked times. Gaps between clips are
deliberate — let the UI breathe, especially while the AI features run.

| # | Cue at | Length | Screen | File |
|---|---|---|---|---|
| 1 | **0:00** | 17.7s | Landing | `01-problem.mp3` |
| 2 | **0:19** | 21.9s | Dashboard → Scenario runner | `02-scenarios.mp3` |
| 3 | **0:42** | 16.0s | Discover | `03-discover.mp3` |
| 4 | **1:00** | 21.9s | Import Evidence — extraction report | `04-resume.mp3` |
| 5 | **1:23** | 19.9s | Assessment | `05-assessment.mp3` |
| 6 | **1:44** | 21.1s | Careers — quadrant map | `06-careers.mp3` |
| 7 | **2:07** | 27.3s | Careers — role synthesis | `07-synthesis.mp3` |
| 8 | **2:36** | 27.3s | Roadmap + hours slider | `08-roadmap.mp3` |
| 9 | **3:05** | 10.8s | Resume Lab | `09-resume-lab.mp3` |
| 10 | **3:17** | 12.0s | AI Inside | `10-close.mp3` |

**Total: 3:15 of speech, 3:29 with 1.5-second gaps.** Measured with `ffprobe`,
not estimated. Cue times assume a 1.5s gap after each clip — tighten or widen
to taste; nothing depends on exact sync.

Need it under three minutes? Drop clip 3 (Discover, 16s) and clip 9
(Resume Lab, 11s) and you land at 3:02 — but both show features worth marks,
so I'd keep them and let the video run long.

---

### 1 · Problem — 0:00

Students aren't short of career advice. They're drowning in it. What they don't
have is an honest measurement of where they stand, a target they can defend,
and a plan in the right order. MargDarshak treats career confusion as a
measurement problem, not a motivation problem.

### 2 · Scenario runner — 0:19

These are the three worked examples printed in the problem statement, run
through the real pipeline. The input on the left, what the brief expected in the
middle, and what we actually produced on the right. Building these found four
genuine bugs in our own engine, including one where a perfect-fit second-year
scored twelve percent. All four are fixed.

### 3 · Discover — 0:42

The brief's first example has a student whose career goal is, literally, not
sure. Checkboxes don't help someone who has never seen what these jobs look like
on a Tuesday. So we show pairs of real work, and infer preference from what they
choose.

### 4 · Resume extraction — 1:00

It reads a resume the way a recruiter does, by scoring claim strength. Built six
React components used daily by forty staff weighs far more than familiar with
React. And the highlighted skills here had no keyword match at all. They were
found by embedding each sentence into a vector space built from our own skill
graph.

### 5 · Assessment — 1:23

Self-report is the least reliable signal in career tools, so this is a real
psychometric test, using two-parameter item response theory. Watch the strip:
ability estimate, standard error, and the information value of the question it
just chose. Answer well and the difficulty climbs.

### 6 · Careers — 1:44

Here is the fix for that twelve percent problem. A role can be exactly right for
you and still be far away. So we score fit and readiness separately. Pursue now.
Build toward. Closer than it's suited. Not for you. One glance answers where do
I belong, and every point is traceable back to a named skill.

### 7 · Role synthesis — 2:07

Every career tool ships a fixed list. If your ambition isn't in the dropdown,
you are effectively told it doesn't exist. So here, generative AI builds a new
node in the knowledge graph. A real role, with a weighted requirement vector
drawn from our hundred and forty-five skill taxonomy, every identifier
validated. Then the same deterministic engine scores her against it. The AI
proposes. The engine reasons.

### 8 · Roadmap — 2:36

This isn't a list. It's a topological sort over a prerequisite graph, so you
will never be told to learn Kubernetes before Docker. Gaps are ranked by return
on hours, and the projects are chosen by greedy set cover. Now watch what
happens when the constraint changes. Readiness moved, the plan got shorter, a
skill entered, and a project was dropped. That is adaptability, made visible.

### 9 · Resume Lab — 3:05

Generic resume tools can tell you a bullet is weak. They cannot tell you that
you have listed Docker and scored twenty-two on it, because they never tested
you. We hold both sides of that comparison.

### 10 · Close — 3:17

And here is the part I would defend hardest. Remove the API key, and the scores,
the matches, the gaps and the roadmap are identical. The model never decides a
number. That is MargDarshak.
