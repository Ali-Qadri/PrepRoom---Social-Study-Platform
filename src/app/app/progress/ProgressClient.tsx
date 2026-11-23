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
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { formatDuration } from "@/lib/utils";
import type { FocusRecord } from "@/lib/supabase/types";
import { Page, PageHeader } from "@/components/layout/Page";

interface ProgressClientProps {
  focusRecords: FocusRecord[];
  totalSeconds: number;
  totalSessions: number;
  completedGoals: number;
  activeGoals: number;
  weekSeconds: number;
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function localKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function parseDay(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div
      className="px-3 py-2 rounded-xl text-[13px]"
      style={{ backgroundColor: "var(--color-inverse)", color: "var(--color-on-inverse)", boxShadow: "var(--shadow-float)" }}
    >
      <p style={{ color: "var(--color-on-inverse-muted)" }}>{label}</p>
      <p className="font-medium num mt-0.5">{formatDuration(Math.round(payload[0].value * 3600)) || "0m"}</p>
    </div>
  );
}

export function ProgressClient({
  focusRecords,
  totalSeconds,
  totalSessions,
  completedGoals,
  activeGoals,
  weekSeconds,
}: ProgressClientProps) {
  const hasData = focusRecords.length > 0;

  const byDate = new Map<string, FocusRecord>();
  for (const r of focusRecords) byDate.set(r.date, r);

  const chartData = Array.from({ length: 30 }).map((_, i) => {
    const date = new Date();
    date.setDate(date.getDate() - (29 - i));
    const record = byDate.get(localKey(date));
    return {
      label: date.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      shortLabel: date.getDate().toString(),
      hours: record ? parseFloat((record.total_seconds / 3600).toFixed(2)) : 0,
    };
  });
  const monthSeconds = focusRecords.reduce((s, r) => s + r.total_seconds, 0);

  const weeklyData = DAYS.map((day, i) => {
    const secs = focusRecords
      .filter((r) => parseDay(r.date).getDay() === i)
      .reduce((s, r) => s + r.total_seconds, 0);
    return { day, label: day, hours: parseFloat((secs / 3600).toFixed(2)) };
  });
  const bestDay = weeklyData.reduce((a, b) => (b.hours > a.hours ? b : a), weeklyData[0]);

  const totalGoals = completedGoals + activeGoals;
  const goalPct = totalGoals ? Math.round((completedGoals / totalGoals) * 100) : 0;

  const tiles = [
    { v: totalSeconds ? formatDuration(totalSeconds) : "0m", l: "Total focus", tile: "var(--tile-lavender)" },
    { v: weekSeconds ? formatDuration(weekSeconds) : "0m", l: "This week", tile: "var(--tile-mint)" },
    { v: String(totalSessions), l: "Sessions", tile: "var(--tile-butter)" },
    { v: String(completedGoals), l: "Goals done", tile: "var(--tile-peach)" },
  ];

  return (
    <Page>
      <PageHeader title="Progress" description="How your focus adds up over time." />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* 30-day chart */}
        <section
          className="rise rounded-[24px] p-6 lg:col-span-2"
          style={{ backgroundColor: "var(--tile-sky)" }}
          aria-labelledby="chart-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 mb-6">
            <div>
              <p className="num font-semibold" style={{ fontSize: 34, lineHeight: 1.1 }}>
                {monthSeconds ? formatDuration(monthSeconds) : "0m"}
              </p>
              <h2 id="chart-title" className="mt-1 text-[15px] font-normal" style={{ color: "var(--color-text-secondary)" }}>
                Focus in the last 30 days
              </h2>
            </div>
          </div>
          {hasData ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chartData} margin={{ top: 8, right: 4, bottom: 0, left: -24 }}>
                <defs>
                  <linearGradient id="focusFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-ink)" stopOpacity={0.14} />
                    <stop offset="100%" stopColor="var(--color-ink)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="var(--color-border)" />
                <XAxis dataKey="shortLabel" tick={{ fill: "var(--color-text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} interval={4} />
                <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}h`} />
                <Tooltip content={<ChartTooltip />} cursor={{ stroke: "var(--color-text-muted)", strokeDasharray: "4 4" }} labelFormatter={(_, p) => p?.[0]?.payload?.label} />
                <Area
                  type="monotone"
                  dataKey="hours"
                  stroke="var(--color-ink)"
                  strokeWidth={2}
                  fill="url(#focusFill)"
                  dot={false}
                  activeDot={{ r: 5, fill: "var(--color-ink)", stroke: "var(--tile-sky)", strokeWidth: 3 }}
                  animationDuration={700}
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex flex-col items-center justify-center text-center gap-3">
              <BarChart3 className="w-6 h-6" style={{ color: "var(--color-text-secondary)" }} />
              <p className="text-sm max-w-[32ch]" style={{ color: "var(--color-text-secondary)" }}>
                Finish a focus session in any room and your chart starts here.
              </p>
              <Link href="/app/discover" className="btn-primary">Find a room</Link>
            </div>
          )}
        </section>

        {/* Stat tiles */}
        <section className="grid grid-cols-2 gap-4 lg:col-span-2 md:grid-cols-4" aria-label="Totals">
          {tiles.map((t, i) => (
            <div key={t.l} className={`tile rise rise-${i + 1} p-5 min-h-[120px] flex flex-col justify-between`} style={{ backgroundColor: t.tile }}>
              <span className="text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{t.l}</span>
              <span className="num font-semibold" style={{ fontSize: 26, lineHeight: 1.1 }}>{t.v}</span>
            </div>
          ))}
        </section>

        {/* Weekly pattern */}
        <section className="card rise rise-2 p-6" aria-labelledby="week-title">
          <div className="flex items-baseline justify-between gap-3 mb-5">
            <h2 id="week-title">By day of week</h2>
            {hasData && bestDay.hours > 0 && (
              <span className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>Most on {bestDay.day}</span>
            )}
          </div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={weeklyData} margin={{ top: 4, right: 4, bottom: 0, left: -24 }}>
              <CartesianGrid vertical={false} stroke="var(--color-border)" />
              <XAxis dataKey="day" tick={{ fill: "var(--color-text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: "var(--color-text-muted)", fontSize: 12 }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}h`} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--color-hover-bg)" }} />
              <Bar dataKey="hours" fill="var(--color-ink)" radius={[8, 8, 8, 8]} maxBarSize={28} animationDuration={600} />
            </BarChart>
          </ResponsiveContainer>
          <p className="mt-3 text-[13px]" style={{ color: "var(--color-text-muted)" }}>Hours from the last 30 days, grouped by weekday.</p>
        </section>

        {/* Goals */}
        <section className="panel-inverse rise rise-3 p-6 flex flex-col justify-between gap-6" aria-labelledby="goals-progress-title">
          <div>
            <h2 id="goals-progress-title" style={{ color: "var(--color-on-inverse)" }}>Goals</h2>
            <p className="mt-1 text-sm" style={{ color: "var(--color-on-inverse-muted)" }}>
              {totalGoals ? `${completedGoals} of ${totalGoals} finished` : "No goals set yet"}
            </p>
          </div>
          <div>
            <p className="num font-semibold" style={{ fontSize: 56, lineHeight: 1, color: "var(--color-on-inverse)" }}>
              {goalPct}%
            </p>
            <div className="bar mt-4" style={{ backgroundColor: "var(--color-inverse-soft)" }} role="progressbar" aria-valuenow={goalPct} aria-valuemin={0} aria-valuemax={100} aria-label="Goals finished">
              <span style={{ width: `${goalPct}%`, backgroundColor: "var(--tile-mint)" }} />
            </div>
          </div>
          <Link
            href="/app/goals"
            className="btn-primary self-start"
            style={{ backgroundColor: "var(--color-on-inverse)", borderColor: "var(--color-on-inverse)", color: "var(--color-inverse)" }}
          >
            {totalGoals ? "Open goals" : "Set a goal"}
          </Link>
        </section>
      </div>
    </Page>
  );
}
