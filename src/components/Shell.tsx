"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Compass,
  LayoutDashboard,
  Map,
  MessageSquareText,
  Mic,
  ScanSearch,
  Target,
  Upload,
  RotateCcw,
  PlayCircle,
  Menu,
  Route,
  X,
  Cpu,
  FileText,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useApp } from "./providers";
import { Badge, cn, Ring } from "./ui";

/**
 * Navigation is grouped into the student's journey, not a flat tool list.
 *
 * A reviewer looking at the screenshots said it "looks like a collection of
 * AI tools rather than a guided career journey" — fair, and the flat list of
 * ten links was the cause. The groups deliberately mirror the three questions
 * the problem statement itself poses: where do I stand, what do I need, what
 * do I do next.
 */
const NAV_GROUPS: {
  label: string;
  step: string;
  items: { href: string; label: string; icon: typeof LayoutDashboard; hint: string }[];
}[] = [
  {
    step: "1",
    label: "Where I stand",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, hint: "Your readiness, measured" },
      // Onboarding was reachable only from the landing page and from empty
      // states that vanish once a profile exists — a dead end for anyone who
      // wanted to re-import a resume or a GitHub handle.
      { href: "/onboarding", label: "Import Evidence", icon: Upload, hint: "Resume, GitHub, your hours" },
      { href: "/assessment", label: "Assessment", icon: Target, hint: "Verify it, don't claim it" },
    ],
  },
  {
    step: "2",
    label: "Where I'm going",
    items: [
      { href: "/discover", label: "Discover", icon: Compass, hint: "Not sure yet? Start here" },
      { href: "/careers", label: "Careers", icon: Map, hint: "Fit vs readiness, 25 roles" },
    ],
  },
  {
    step: "3",
    label: "What I do next",
    items: [
      { href: "/roadmap", label: "Roadmap", icon: Route, hint: "Your week-by-week plan" },
      { href: "/resume", label: "Resume Lab", icon: FileText, hint: "Claimed vs proven" },
      { href: "/jd-fit", label: "Job Fit", icon: ScanSearch, hint: "Should I apply?" },
      { href: "/interview", label: "Mock Interview", icon: Mic, hint: "Rehearse and get graded" },
    ],
  },
  {
    step: "",
    label: "Anytime",
    items: [
      { href: "/mentor", label: "Mentor", icon: MessageSquareText, hint: "Ask about your plan" },
      { href: "/ai", label: "AI Inside", icon: Cpu, hint: "What the AI actually does" },
    ],
  },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const { state, loadDemo, reset, busy } = useApp();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const readiness = state?.readiness.score ?? 0;
  const name = state?.profile.name;

  return (
    <div className="relative flex min-h-screen bg-ink-950">
      <div className="pointer-events-none fixed inset-0 grid-bg opacity-70" />

      {/* ---------------------------------------------------------- sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col border-r border-ink-700 bg-ink-900/90 backdrop-blur-xl transition-transform lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <Link href="/" className="flex items-center gap-2.5 border-b border-ink-700 px-5 py-[18px]">
          <div className="relative shrink-0">
            <BrandMark size={34} />
            <span className="pulse-ring absolute inset-0 rounded-lg border border-volt-400" />
          </div>
          <div>
            <div className="text-[15px] font-bold leading-none tracking-tight text-white">
              MargDarshak <span className="text-volt-300">AI</span>
            </div>
            <div className="mt-1 text-[10px] font-medium uppercase tracking-[0.14em] text-mist-500">
              AI Career Platform
            </div>
          </div>
        </Link>

        <nav className="flex-1 overflow-y-auto p-3">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-3 last:mb-0">
              <div className="mb-1 flex items-center gap-1.5 px-3">
                {group.step && (
                  <span className="grid h-3.5 w-3.5 place-items-center rounded-full bg-ink-700 font-mono text-[8.5px] font-bold text-volt-300">
                    {group.step}
                  </span>
                )}
                <span className="text-[9.5px] font-semibold uppercase tracking-[0.14em] text-mist-600">
                  {group.label}
                </span>
              </div>
              <div className="space-y-0.5">
          {group.items.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors",
                  active ? "bg-volt-500/12 text-white" : "text-mist-400 hover:bg-ink-800 hover:text-mist-100",
                )}
              >
                <Icon
                  className={cn("mt-0.5 h-[17px] w-[17px] shrink-0", active ? "text-volt-300" : "text-mist-500")}
                  strokeWidth={2}
                />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-tight">{item.label}</span>
                  <span className="block text-[11px] leading-tight text-mist-500">{item.hint}</span>
                </span>
                {active && <span className="ml-auto mt-1.5 h-1.5 w-1.5 rounded-full bg-volt-400" />}
              </Link>
            );
          })}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-2 border-t border-ink-700 p-3">
          <div className="flex items-center gap-2 rounded-lg border border-ink-700 bg-ink-850 px-2.5 py-2">
            <Cpu className="h-3.5 w-3.5 shrink-0 text-mist-500" />
            <div className="min-w-0 flex-1">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-mist-500">Engine</div>
              <div className="truncate text-[11px] text-mist-300">
                {!state ? "Checking…" : state.engine.llm ? `LLM: ${state.engine.provider}` : "Deterministic · no key needed"}
              </div>
            </div>
            <span
              className={cn(
                "h-1.5 w-1.5 shrink-0 rounded-full",
                !state ? "bg-mist-600" : state.engine.llm ? "bg-emerald-400" : "bg-volt-400",
              )}
            />
          </div>

          <button
            onClick={() => void loadDemo()}
            disabled={busy === "demo"}
            className="btn btn-ghost w-full !text-[12px]"
          >
            <PlayCircle className="h-3.5 w-3.5" />
            {busy === "demo" ? "Loading…" : "Load demo student"}
          </button>
          <button
            onClick={() => void reset()}
            disabled={busy === "reset"}
            className="w-full rounded-lg px-3 py-1.5 text-[11px] font-medium text-mist-500 transition-colors hover:bg-ink-800 hover:text-rose-300"
          >
            <RotateCcw className="mr-1 inline h-3 w-3" />
            Reset my data
          </button>
        </div>
      </aside>

      {open && (
        <div className="fixed inset-0 z-30 bg-black/60 lg:hidden" onClick={() => setOpen(false)} />
      )}

      {/* ------------------------------------------------------------ main */}
      {/* min-w-0 is load-bearing: a flex item defaults to min-width:auto and so
          refuses to shrink below its content's intrinsic width, which made the
          whole page scroll sideways by ~100px on a phone. */}
      <div className="relative z-10 flex min-h-screen min-w-0 flex-1 flex-col lg:ml-[248px]">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-ink-700 bg-ink-950/80 px-5 py-3 backdrop-blur-xl">
          <button className="btn btn-ghost !px-2 !py-2 lg:hidden" onClick={() => setOpen((v) => !v)}>
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>

          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">
              {name ? `${name}` : "Your career, measured"}
            </div>
            <div className="truncate text-[11px] text-mist-500">
              {state?.profile.onboarded
                ? `${state.profile.education.degree} ${state.profile.education.branch} · ${state.profile.education.gradYear} · ${state.profile.hoursPerWeek}h/week`
                : "Start by importing a resume, or load the demo student"}
            </div>
          </div>

          {state?.targetRoleId && (
            <Badge tone="volt" className="hidden sm:inline-flex">
              <Target className="h-3 w-3" />
              {state.matches.find((m) => m.roleId === state.targetRoleId)?.score ?? 0}% fit
            </Badge>
          )}

          <div className="flex items-center gap-2.5 rounded-xl border border-ink-700 bg-ink-850 py-1 pl-3 pr-1.5">
            <div className="text-right">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-mist-500">Readiness</div>
              <div className="text-[11px] font-medium text-mist-200">{state?.readiness.band ?? "—"}</div>
            </div>
            <Ring value={readiness} size={42} stroke={4} />
          </div>
        </header>

        <main className="min-w-0 flex-1 px-5 py-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
