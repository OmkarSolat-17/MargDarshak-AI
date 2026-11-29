"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Bar,
  BarChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS = { fill: "#6b7490", fontSize: 10 };

function TipBox({
  active,
  payload,
  label,
  suffix = "",
}: {
  active?: boolean;
  payload?: { name?: string; value?: number | string; color?: string }[];
  label?: string | number;
  suffix?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-ink-600 bg-ink-900/95 px-3 py-2 shadow-xl backdrop-blur">
      {label !== undefined && (
        <div className="mb-1 text-[11px] font-semibold text-white">{label}</div>
      )}
      {payload.map((p, i) => (
        <div key={i} className="flex items-center gap-2 text-[11px] text-mist-300">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: p.color }} />
          {p.name}: <span className="font-mono text-white">{p.value}{suffix}</span>
        </div>
      ))}
    </div>
  );
}

export function SkillRadar({
  data,
  height = 280,
}: {
  data: { skill: string; you: number; target: number }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="76%">
        <PolarGrid stroke="#222738" />
        <PolarAngleAxis dataKey="skill" tick={{ ...AXIS, fontSize: 9.5 }} />
        <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
        <Radar
          name="Role bar"
          dataKey="target"
          stroke="#fb7185"
          strokeWidth={1.4}
          strokeDasharray="4 3"
          fill="#fb7185"
          fillOpacity={0.07}
        />
        <Radar name="You" dataKey="you" stroke="#818cf8" strokeWidth={2} fill="#6366f1" fillOpacity={0.3} />
        <Legend
          wrapperStyle={{ fontSize: 11, color: "#8d96b0", paddingTop: 6 }}
          iconType="plainline"
          iconSize={14}
        />
        <Tooltip content={<TipBox />} />
      </RadarChart>
    </ResponsiveContainer>
  );
}

export function ProjectionChart({
  history,
  projection,
  height = 200,
}: {
  history: { t: number; readiness: number }[];
  projection: { week: number; projected: number }[];
  height?: number;
}) {
  const data = [
    ...history.map((h, i) => ({
      label: `W-${history.length - i - 1 || 0}`,
      actual: h.readiness,
      projected: null as number | null,
    })),
    ...projection.map((p) => ({
      label: `+${p.week}w`,
      actual: p.week === 0 ? p.projected : null,
      projected: p.projected,
    })),
  ];

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
        <defs>
          <linearGradient id="gActual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity={0.55} />
            <stop offset="100%" stopColor="#818cf8" stopOpacity={0} />
          </linearGradient>
          <linearGradient id="gProj" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.32} />
            <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#1b2032" vertical={false} />
        <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={24} />
        <YAxis domain={[0, 100]} tick={AXIS} axisLine={false} tickLine={false} width={40} />
        <Tooltip content={<TipBox />} />
        <Area
          type="monotone"
          dataKey="actual"
          name="Actual"
          stroke="#818cf8"
          strokeWidth={2.2}
          fill="url(#gActual)"
          connectNulls
        />
        <Area
          type="monotone"
          dataKey="projected"
          name="If you follow the plan"
          stroke="#22d3ee"
          strokeWidth={2}
          strokeDasharray="5 4"
          fill="url(#gProj)"
          connectNulls
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function GapBars({
  data,
  height = 260,
}: {
  data: { name: string; priority: number; hours: number; tier: string }[];
  height?: number;
}) {
  const color = (tier: string) =>
    tier === "critical" ? "#fb7185" : tier === "important" ? "#fbbf24" : "#818cf8";
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, left: 4, bottom: 4 }}>
        <CartesianGrid stroke="#1b2032" horizontal={false} />
        <XAxis type="number" tick={AXIS} axisLine={false} tickLine={false} />
        <YAxis
          type="category"
          dataKey="name"
          tick={{ ...AXIS, fontSize: 10.5 }}
          axisLine={false}
          tickLine={false}
          width={128}
        />
        <Tooltip content={<TipBox />} cursor={{ fill: "#ffffff07" }} />
        <Bar dataKey="priority" name="Return on hours" radius={[0, 4, 4, 0]} barSize={13}>
          {data.map((d, i) => (
            <Cell key={i} fill={color(d.tier)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function CategoryBars({
  data,
  height = 220,
}: {
  data: { category: string; level: number; color: string }[];
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={data} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
        <CartesianGrid stroke="#1b2032" vertical={false} />
        <XAxis dataKey="category" tick={{ ...AXIS, fontSize: 9.5 }} axisLine={false} tickLine={false} interval={0} angle={-18} dy={8} height={44} />
        <YAxis domain={[0, 100]} tick={AXIS} axisLine={false} tickLine={false} width={40} />
        <Tooltip content={<TipBox />} cursor={{ fill: "#ffffff07" }} />
        <Bar dataKey="level" name="Avg level" radius={[4, 4, 0, 0]} barSize={26}>
          {data.map((d, i) => (
            <Cell key={i} fill={d.color} fillOpacity={0.85} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
