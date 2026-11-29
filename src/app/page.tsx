import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  BrainCircuit,
  FileSearch,
  GitBranch,
  GitCompareArrows,
  Github,
  Gauge,
  LineChart,
  MessageSquareText,
  Mic,
  Network,
  ScanSearch,
  Sparkles,
  Target,
  Wand2,
} from "lucide-react";
import { SKILLS } from "@/lib/data/skills";
import { ROLES } from "@/lib/data/roles";
import { QUESTIONS } from "@/lib/data/questions";
import { PROJECTS } from "@/lib/data/projects";
import { RESOURCES } from "@/lib/data/resources";
import { TOUCHPOINT_COUNTS } from "@/lib/data/touchpoints";

const QUESTIONS_ASKED = [
  {
    q: "Where do I actually stand?",
    a: "Not where you think. We fuse your resume, your GitHub and an adaptive test into one calibrated skill vector — and label every number with how much we trust it.",
    icon: Gauge,
  },
  {
    q: "What do I need for the job I want?",
    a: "A weighted requirement vector per role, scored against you, with the contribution of every skill made visible. You can argue with the recommendation.",
    icon: Target,
  },
  {
    q: "What do I do on Monday morning?",
    a: "A prerequisite-ordered plan packed into your real weekly hours, with the portfolio projects that cover the most gap per hour you spend.",
    icon: GitBranch,
  },
];

const PILLARS = [
  {
    icon: FileSearch,
    title: "Evidence, not self-report",
    body: "Resume text and public repos are parsed into skill signals with quoted evidence. A sentence like \"reduced p95 from 800ms to 120ms\" is read as a stronger claim than \"familiar with performance\".",
    tag: "TF-IDF vector space + cue-band extraction",
  },
  {
    icon: BrainCircuit,
    title: "Adaptive assessment (2PL IRT)",
    body: "The test picks each next question by maximum Fisher information at your current ability estimate. Strong candidates get harder items fast; nobody sits through ten impossible ones.",
    tag: "EAP ability estimation with SE convergence",
  },
  {
    icon: Network,
    title: "Explainable role matching",
    body: "Skill fit, interest fit and market reality combine with fixed, auditable weights — plus a penalty for hard blockers, so you can't 'match' a backend role with no SQL.",
    tag: "60 / 25 / 15 weighting, per-skill contributions",
  },
  {
    icon: Boxes,
    title: "Roadmaps that respect prerequisites",
    body: "Gaps are topologically sorted over a skill DAG, then packed into your weekly hours. You will never be told to learn Kubernetes before Docker.",
    tag: "Kahn's algorithm + return-on-hours tie-break",
  },
  {
    icon: LineChart,
    title: "Projects chosen by set-cover",
    body: "Portfolio projects are selected greedily to cover the maximum share of your prioritised gaps per hour invested — not four tutorials that prove the same thing four times.",
    tag: "Greedy weighted set-cover",
  },
  {
    icon: ScanSearch,
    title: "Paste any real job description",
    body: "Get an honest apply / don't-apply verdict in seconds, with the must-have gaps that would bin your resume and the quick wins that wouldn't.",
    tag: "Section-weighted requirement extraction",
  },
  {
    icon: Wand2,
    title: "Your career isn't in the dropdown",
    body: "Describe any role — \u201cML for climate and satellite data\u201d — and generative AI synthesises a new node in the knowledge graph, which the deterministic engine then scores you against. The AI proposes; the engine reasons.",
    tag: "Schema-constrained generation, validated against the taxonomy",
  },
  {
    icon: Mic,
    title: "Interviewed on your own gaps",
    body: "Questions written from your verified strengths, your critical gaps and your own roadmap projects \u2014 then your answers graded against a rubric, with the exact rewrite instruction.",
    tag: "Grounded generation + rubric scoring",
  },
  {
    icon: GitCompareArrows,
    title: "You can watch the plan react",
    body: "Ship a project or move the hours slider and see precisely what changed: readiness up 12, a stage crossed, three weeks shorter, a skill dropped out.",
    tag: "Plan snapshot diffing",
  },
];

export default function Landing() {
  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="aurora" />
      <div className="pointer-events-none absolute inset-0 grid-bg" />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-24">
        {/* ---------------------------------------------------------- nav */}
        <header className="flex items-center justify-between py-7">
          <div className="flex items-center gap-2.5">
            <div className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-volt-500 to-aqua-500">
              <Sparkles className="h-4.5 w-4.5 text-white" strokeWidth={2.5} />
            </div>
            <div>
              <div className="text-[17px] font-bold leading-none tracking-tight text-white">Lakshya</div>
              <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.16em] text-mist-500">
                AI Career Development Platform
              </div>
            </div>
          </div>
          <Link href="/dashboard" className="btn btn-ghost">
            Open the app <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </header>

        {/* --------------------------------------------------------- hero */}
        <section className="pt-10 pb-16 md:pt-20">
          <div className="mb-6 flex flex-wrap gap-2">
            <div className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-aqua-400" />
              Hybrid intelligence — {TOUCHPOINT_COUNTS.deterministic} deterministic + {TOUCHPOINT_COUNTS.generative} generative touchpoints
            </div>
            <div className="chip">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Still fully functional with zero API keys
            </div>
          </div>

          <p className="mb-4 text-[13px] text-mist-400">
            <span lang="hi" className="text-mist-200">लक्ष्य</span>{" "}
            <span className="text-mist-500">· Hindi for</span>{" "}
            <em className="not-italic text-mist-200">&ldquo;the target&rdquo;</em>
          </p>

          <h1 className="max-w-4xl text-[2.6rem] font-extrabold leading-[1.05] tracking-tight text-white md:text-[4rem]">
            Career confusion is a{" "}
            <span className="text-gradient">measurement problem</span>, not a motivation problem.
          </h1>

          <p className="mt-6 max-w-2xl text-[17px] leading-relaxed text-mist-300">
            Students don&apos;t lack advice — they drown in it. What they lack is an honest
            measurement of where they stand, a defensible target, and a plan that respects the order
            things have to be learned in. Lakshya computes all three, and shows its working.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link href="/onboarding" className="btn btn-primary !px-6 !py-3 !text-[15px]">
              Build my profile <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/dashboard" className="btn btn-ghost !px-6 !py-3 !text-[15px]">
              <Github className="h-4 w-4" /> See it with a demo student
            </Link>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-x-8 gap-y-5 border-t border-ink-700 pt-7 sm:grid-cols-5">
            {[
              ["Skills in the graph", SKILLS.length],
              ["Career roles modelled", ROLES.length],
              ["Calibrated test items", QUESTIONS.length],
              ["Portfolio projects", PROJECTS.length],
              ["Curated resources", RESOURCES.length],
            ].map(([label, n]) => (
              <div key={String(label)}>
                <div className="font-mono text-2xl font-semibold text-white">{n as number}</div>
                <div className="mt-0.5 text-[11px] uppercase tracking-wider text-mist-500">{label}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------- three questions */}
        <section className="py-14">
          <div className="mb-8">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-volt-300">
              The three questions
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white md:text-3xl">
              Every student is stuck on one of these.
            </h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {QUESTIONS_ASKED.map(({ q, a, icon: Icon }) => (
              <div key={q} className="glass glass-hover rounded-2xl p-6">
                <Icon className="h-5 w-5 text-volt-300" strokeWidth={2} />
                <h3 className="mt-4 text-[15px] font-semibold leading-snug text-white">{q}</h3>
                <p className="mt-2.5 text-[13.5px] leading-relaxed text-mist-400">{a}</p>
              </div>
            ))}
          </div>
        </section>

        {/* -------------------------------------------------------- how */}
        <section className="py-14">
          <div className="mb-8">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-aqua-400">
              Under the hood
            </div>
            <h2 className="max-w-3xl text-2xl font-bold tracking-tight text-white md:text-3xl">
              Real algorithms, not prompts in a trench coat.
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-mist-400">
              Maths that should be auditable is computed deterministically — scores, matches, gaps,
              schedules. Judgement that genuinely needs a language model gets one: inventing a role
              profile for a career nobody enumerated, interviewing you, grading an open-ended
              answer. The model never decides a number, which is why the product still works
              end-to-end with no key at all.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {PILLARS.map(({ icon: Icon, title, body, tag }) => (
              <div key={title} className="glass glass-hover flex flex-col rounded-2xl p-6">
                <div className="grid h-9 w-9 place-items-center rounded-lg border border-ink-600 bg-ink-800">
                  <Icon className="h-4 w-4 text-volt-300" strokeWidth={2} />
                </div>
                <h3 className="mt-4 text-[15px] font-semibold text-white">{title}</h3>
                <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-mist-400">{body}</p>
                <div className="mt-4 font-mono text-[10.5px] uppercase tracking-wider text-mist-500">{tag}</div>
              </div>
            ))}
          </div>
        </section>

        {/* ------------------------------------------------------- mentor */}
        <section className="py-14">
          <div className="glass relative overflow-hidden rounded-3xl p-8 md:p-12">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-volt-500/15 blur-3xl" />
            <div className="relative grid gap-8 md:grid-cols-[1.1fr_1fr] md:items-center">
              <div>
                <MessageSquareText className="h-6 w-6 text-aqua-400" />
                <h2 className="mt-4 text-2xl font-bold tracking-tight text-white md:text-[2rem]">
                  A mentor that can only talk about <em className="not-italic text-gradient">your</em> data.
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-mist-300">
                  Every answer is grounded in a block built from your real profile: your readiness
                  breakdown, your gap list with hours, your roadmap, this week&apos;s tasks. With no
                  API key it answers from the engine directly. With a key, the model rewrites the
                  same grounded facts — and is instructed never to invent a number.
                </p>
                <Link href="/mentor" className="btn btn-primary mt-7">
                  Talk to it <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="rounded-2xl border border-ink-600 bg-ink-900/70 p-5">
                <div className="mb-3 flex items-center gap-2 text-[11px] uppercase tracking-wider text-mist-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> grounded-engine · 14ms
                </div>
                <p className="text-[13px] font-medium text-mist-200">
                  &ldquo;Should I switch from backend to data analytics?&rdquo;
                </p>
                <div className="mt-3 space-y-2 border-l-2 border-volt-500/40 pl-3 text-[13px] leading-relaxed text-mist-400">
                  <p>
                    <strong className="text-white">Backend Engineer: 325h to ready. Data Analyst: 410h.</strong>
                  </p>
                  <p>
                    Staying on Backend is 85h cheaper. Switch only if the work itself appeals more —
                    not because the grass looks shorter.
                  </p>
                  <p>Shared ground: SQL, Database Design, Communication.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- cta */}
        <section className="pt-10">
          <div className="flex flex-col items-center rounded-3xl border border-ink-700 bg-gradient-to-b from-ink-850 to-ink-900 px-8 py-14 text-center">
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-white">
              Stop guessing. Start measuring.
            </h2>
            <p className="mt-3 max-w-xl text-[15px] text-mist-400">
              Import a resume, take a twelve-minute adaptive test, and leave with a week-by-week plan
              you can export to Notion.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link href="/onboarding" className="btn btn-primary !px-6 !py-3 !text-[15px]">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/careers" className="btn btn-ghost !px-6 !py-3 !text-[15px]">
                Browse {ROLES.length} career paths
              </Link>
            </div>
          </div>

          <p className="mt-8 text-center text-[11.5px] leading-relaxed text-mist-500">
            Built for the UnsaidTalks <strong className="text-mist-400">Build Your Career AI Hackathon</strong>.
            Salary bands are a seeded India reference dataset for 2025-26 — directional guidance, not a live market feed.
          </p>
        </section>
      </div>
    </div>
  );
}
