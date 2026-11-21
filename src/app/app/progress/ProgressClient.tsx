"use client";

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
} from "recharts";
import { formatDuration } from "@/lib/utils";
import type { FocusRecord } from "@/lib/supabase/types";

interface ProgressClientProps {
  focusRecords: FocusRecord[];
  totalSeconds: number;
  totalSessions: number;
  completedGoals: number;
  activeGoals: number;
  weekSeconds: number;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const DUMMY_CHART = Array.from({ length: 30 }).map((_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (29 - i));
  const dateStr = date.toISOString().split("T")[0];
  const base = [0, 0.5, 1.2, 0.8, 2.1, 1.5, 0.3, 0, 1.0, 1.8, 0.6, 2.5, 1.9, 0.4,
    0, 0.7, 1.3, 2.0, 0.9, 1.6, 0.2, 0, 1.1, 1.7, 2.3, 1.4, 0.8, 0, 0.5, 1.9];
  return {
    date: dateStr,
    label: `${DAYS[date.getDay()]} ${date.getDate()}`,
    shortLabel: date.getDate().toString(),
    hours: base[i],
    sessions: Math.ceil(base[i] * 2),
  };
});

const DUMMY_WEEKLY = [
  { day: "Sun", hours: 0.4 },
  { day: "Mon", hours: 1.5 },
  { day: "Tue", hours: 2.1 },
  { day: "Wed", hours: 1.8 },
  { day: "Thu", hours: 2.4 },
  { day: "Fri", hours: 1.2 },
  { day: "Sat", hours: 0.6 },
];

export function ProgressClient({
  focusRecords,
  totalSeconds,
  totalSessions,
  completedGoals,
  activeGoals,
  weekSeconds,
}: ProgressClientProps) {
  const hasData = focusRecords.length > 0;

  const chartData = hasData
    ? Array.from({ length: 30 }).map((_, i) => {
        const date = new Date();
        date.setDate(date.getDate() - (29 - i));
        const dateStr = date.toISOString().split("T")[0];
        const record = focusRecords.find((r) => r.date === dateStr);
        return {
          date: dateStr,
          label: `${DAYS[date.getDay()]} ${date.getDate()}`,
          shortLabel: date.getDate().toString(),
          hours: record ? parseFloat((record.total_seconds / 3600).toFixed(2)) : 0,
          sessions: record?.sessions_count ?? 0,
        };
      })
    : DUMMY_CHART;

  const weeklyData = hasData
    ? DAYS.map((day, i) => {
        const dayRecords = focusRecords.filter((r) => new Date(r.date).getDay() === i);
        const totalHours = dayRecords.reduce((s, r) => s + r.total_seconds, 0) / 3600;
        return { day, hours: parseFloat(totalHours.toFixed(2)) };
      })
    : DUMMY_WEEKLY;

  const displayTotal = totalSeconds || 42300;
  const displaySessions = totalSessions || 24;
  const displayWeek = weekSeconds || 5820;
  const displayCompleted = completedGoals || 7;

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (!active || !payload?.length) return null;
    return (
      <div
        className="px-3 py-2 shadow-sm"
        style={{
          backgroundColor: "var(--color-elevated)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-sm)",
          fontSize: "var(--text-xs)",
        }}
      >
        <p style={{ color: "var(--color-text-muted)" }}>{label}</p>
        {payload.map((p: any) => (
          <p key={p.name} className="font-medium mt-0.5" style={{ color: "var(--color-text-primary)" }}>
            {p.name === "hours"
              ? formatDuration(p.value * 3600)
              : `${p.value} sessions`}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div
      className="max-w-3xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      {/* Header */}
      <h1
        className="font-semibold tracking-tight"
        style={{ fontSize: "var(--text-page)" }}
      >
        Progress
      </h1>
      <p
        className="mt-1 mb-8"
        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
      >
        Your focus habits and study patterns
      </p>

      {/* Stats — inline summary, no cards */}
      <div
        className="flex flex-wrap items-baseline gap-x-6 gap-y-2 pb-6 mb-8"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <div>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)" }}>
            {formatDuration(displayTotal)}
          </span>
          <span
            className="ml-1.5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            total focus
          </span>
        </div>
        <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>·</span>
        <div>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)" }}>
            {displaySessions}
          </span>
          <span
            className="ml-1.5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            sessions
          </span>
        </div>
        <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>·</span>
        <div>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)" }}>
            {formatDuration(displayWeek)}
          </span>
          <span
            className="ml-1.5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            this week
          </span>
        </div>
        <span style={{ color: "var(--color-text-muted)", fontSize: "var(--text-xs)" }}>·</span>
        <div>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)" }}>
            {displayCompleted}
          </span>
          <span
            className="ml-1.5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            goals done
          </span>
        </div>
      </div>

      {/* Focus chart — no card container */}
      <section className="mb-10">
        <h2
          className="font-medium mb-1"
          style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}
        >
          Focus — Last 30 Days
        </h2>
        <p
          className="mb-5"
          style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
        >
          Daily focus time in hours
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={chartData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <defs>
              <linearGradient id="focusGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0D9488" stopOpacity={0.15} />
                <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="shortLabel"
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval={4}
            />
            <YAxis
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}h`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Area
              type="monotone"
              dataKey="hours"
              stroke="#0D9488"
              strokeWidth={1.5}
              fill="url(#focusGradient)"
              dot={false}
              activeDot={{ r: 3, fill: "#0D9488" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </section>

      {/* Weekly pattern — separated by divider, no card */}
      <div
        className="pt-8"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <h2
          className="font-medium mb-1"
          style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}
        >
          Weekly Pattern
        </h2>
        <p
          className="mb-5"
          style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
        >
          Average hours per day of the week
        </p>
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={weeklyData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
            <XAxis
              dataKey="day"
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "var(--color-text-muted)", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v}h`}
            />
            <Tooltip content={<CustomTooltip />} />
            <Bar dataKey="hours" fill="#0D9488" radius={[3, 3, 0, 0]} maxBarSize={32} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
