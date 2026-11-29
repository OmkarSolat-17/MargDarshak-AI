"use client";

import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { ReactNode } from "react";

export function cn(...inputs: Parameters<typeof clsx>) {
  return twMerge(clsx(inputs));
}

export function Card({
  children,
  className,
  hover,
}: {
  children: ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={cn("glass rounded-2xl", hover && "glass-hover", className)}>{children}</div>
  );
}

export function SectionTitle({
  eyebrow,
  title,
  sub,
  right,
}: {
  eyebrow?: string;
  title: string;
  sub?: string;
  right?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && (
          <div className="mb-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-volt-300">
            {eyebrow}
          </div>
        )}
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        {sub && <p className="mt-1 max-w-2xl text-sm text-mist-400">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

const TONE: Record<string, string> = {
  neutral: "border-ink-500 bg-ink-800 text-mist-300",
  volt: "border-volt-500/40 bg-volt-500/12 text-volt-300",
  aqua: "border-aqua-500/40 bg-aqua-500/12 text-aqua-400",
  good: "border-emerald-400/40 bg-emerald-400/12 text-emerald-300",
  warn: "border-amber-400/40 bg-amber-400/12 text-amber-300",
  bad: "border-rose-400/40 bg-rose-400/12 text-rose-300",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: ReactNode;
  tone?: keyof typeof TONE;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium",
        TONE[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Meter({
  value,
  target,
  className,
  tone = "volt",
}: {
  value: number;
  target?: number;
  className?: string;
  tone?: "volt" | "good" | "warn" | "bad";
}) {
  const colors = {
    volt: "from-volt-500 to-aqua-500",
    good: "from-emerald-500 to-teal-400",
    warn: "from-amber-500 to-orange-400",
    bad: "from-rose-500 to-pink-500",
  };
  return (
    <div className={cn("relative h-1.5 w-full overflow-hidden rounded-full bg-ink-700", className)}>
      <div
        className={cn("h-full rounded-full bg-gradient-to-r transition-all duration-700", colors[tone])}
        style={{ width: `${Math.max(0, Math.min(100, value))}%` }}
      />
      {target !== undefined && (
        <div
          className="absolute top-1/2 h-3 w-0.5 -translate-y-1/2 rounded bg-white/70"
          style={{ left: `calc(${Math.max(0, Math.min(100, target))}% - 1px)` }}
          title={`Target ${target}`}
        />
      )}
    </div>
  );
}

export function Ring({
  value,
  size = 128,
  stroke = 10,
  label,
  sub,
}: {
  value: number;
  size?: number;
  stroke?: number;
  label?: string;
  sub?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, value));
  const offset = c - (pct / 100) * c;
  const hue = pct >= 75 ? "#34d399" : pct >= 50 ? "#818cf8" : pct >= 30 ? "#fbbf24" : "#fb7185";

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={hue} />
            <stop offset="100%" stopColor="#22d3ee" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1b2032" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring-${size})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 1.1s cubic-bezier(.22,.61,.36,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-[1.6rem] font-semibold leading-none text-white">
          {Math.round(pct)}
        </span>
        {label && <span className="mt-1 text-[10px] font-semibold uppercase tracking-widest text-mist-400">{label}</span>}
        {sub && <span className="mt-0.5 text-[10px] text-mist-500">{sub}</span>}
      </div>
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: "default" | "good" | "warn" | "bad";
}) {
  const toneCls =
    tone === "good" ? "text-emerald-300" : tone === "warn" ? "text-amber-300" : tone === "bad" ? "text-rose-300" : "text-white";
  return (
    <div>
      <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-mist-500">{label}</div>
      <div className={cn("mt-1 font-mono text-xl font-semibold leading-none", toneCls)}>{value}</div>
      {hint && <div className="mt-1 text-[11px] leading-snug text-mist-500">{hint}</div>}
    </div>
  );
}

export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-ink-600 px-6 py-14 text-center">
      <div className="text-sm font-semibold text-mist-200">{title}</div>
      <p className="mt-1 max-w-md text-sm text-mist-500">{body}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-lg", className)} />;
}

export function Tooltip({ children, text }: { children: ReactNode; text: string }) {
  return (
    <span className="group relative inline-flex">
      {children}
      <span className="pointer-events-none absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-lg border border-ink-600 bg-ink-900 p-2.5 text-[11px] leading-relaxed text-mist-300 opacity-0 shadow-xl transition-opacity group-hover:opacity-100">
        {text}
      </span>
    </span>
  );
}
