"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight, History } from "lucide-react";
import Link from "next/link";
import { formatDuration } from "@/lib/utils";
import { Page, PageHeader, EmptyState } from "@/components/layout/Page";
import { Segmented } from "@/components/ui/segmented";

interface FocusRecord {
  id: string;
  date: string;
  total_seconds: number;
  sessions_count: number;
  room_id?: string | null;
}

interface Props {
  focusRecords: FocusRecord[];
  roomNames: Record<string, string>;
}

type Filter = "all" | "7d" | "30d";

/** Parse a YYYY-MM-DD date as a local date (not UTC midnight). */
function parseDay(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}
function key(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function FocusHistoryClient({ focusRecords, roomNames }: Props) {
  const [filter, setFilter] = useState<Filter>("all");
  const today = new Date();
  const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

  const filtered = useMemo(() => {
    if (filter === "all") return focusRecords;
    const days = filter === "7d" ? 7 : 30;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);
    return focusRecords.filter((r) => parseDay(r.date) >= cutoff);
  }, [focusRecords, filter]);

  const grouped = useMemo(() => {
    const groups: Record<string, FocusRecord[]> = {};
    for (const record of filtered) {
      const k = record.date.slice(0, 7);
      (groups[k] ??= []).push(record);
    }
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const byDay = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of focusRecords) m.set(r.date, (m.get(r.date) ?? 0) + r.total_seconds);
    return m;
  }, [focusRecords]);

  const totalSeconds = filtered.reduce((s, r) => s + r.total_seconds, 0);
  const totalSessions = filtered.reduce((s, r) => s + r.sessions_count, 0);
  const activeDays = new Set(filtered.map((r) => r.date)).size;
  const maxSeconds = Math.max(...filtered.map((r) => r.total_seconds), 1);

  /* Calendar grid for the shown month */
  const firstDow = month.getDay();
  const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: Array<Date | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const monthMax = Math.max(
    ...cells.map((d) => (d ? byDay.get(key(d)) ?? 0 : 0)),
    1,
  );

  const formatMonthLabel = (k: string) => {
    const [y, m] = k.split("-");
    return new Date(parseInt(y), parseInt(m) - 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  return (
    <Page>
      <PageHeader
        title="Focus history"
        description="Every session you've finished, day by day."
        actions={
          <Segmented
            label="Time range"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "All time" },
              { value: "30d", label: "30 days" },
              { value: "7d", label: "7 days" },
            ]}
          />
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 flex flex-col gap-8">
          {/* Summary */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            {[
              { v: totalSeconds ? formatDuration(totalSeconds) : "0m", l: "Total focus" },
              { v: String(totalSessions), l: "Sessions" },
              { v: String(activeDays), l: "Active days" },
            ].map((s, i) => (
              <div key={s.l} className={`card rise rise-${i + 1} p-4 sm:p-5`}>
                <p className="num font-semibold text-[22px] sm:text-[28px] leading-tight">{s.v}</p>
                <p className="mt-1.5 text-[13px] sm:text-sm" style={{ color: "var(--color-text-secondary)" }}>{s.l}</p>
              </div>
            ))}
          </div>

          {/* Timeline */}
          {grouped.length === 0 ? (
            <EmptyState
              icon={<History className="w-5 h-5" />}
              title={focusRecords.length ? "Nothing in this range" : "No sessions yet"}
              body={focusRecords.length ? "Pick a longer range to see older sessions." : "Start a timer in any room and your focus time shows up here."}
              action={!focusRecords.length ? <Link href="/app/discover" className="btn-primary">Find a room</Link> : undefined}
            />
          ) : (
            grouped.map(([monthKey, records]) => (
              <section key={monthKey} aria-label={formatMonthLabel(monthKey)}>
                <h2 className="mb-3">{formatMonthLabel(monthKey)}</h2>
                <ul className="card p-2">
                  {records.map((record, i) => {
                    const d = parseDay(record.date);
                    return (
                      <li
                        key={record.id}
                        className={`rise rise-${Math.min(i + 1, 5)} flex items-center gap-4 px-3 py-3 rounded-[14px] hover-bg-row`}
                      >
                        <span
                          className="w-12 h-12 rounded-[14px] flex flex-col items-center justify-center flex-shrink-0"
                          style={{ backgroundColor: "var(--tile-lavender)" }}
                        >
                          <span className="num font-semibold leading-none">{d.getDate()}</span>
                          <span className="text-[11px] mt-0.5" style={{ color: "var(--color-text-secondary)" }}>
                            {d.toLocaleDateString("en-US", { weekday: "short" })}
                          </span>
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="flex items-baseline gap-2">
                            <span className="font-medium num">{formatDuration(record.total_seconds)}</span>
                            <span className="text-[13px] num" style={{ color: "var(--color-text-muted)" }}>
                              {record.sessions_count} {record.sessions_count === 1 ? "session" : "sessions"}
                            </span>
                          </span>
                          <span className="bar mt-2 block max-w-[280px]" aria-hidden="true">
                            <span style={{ width: `${Math.max(4, (record.total_seconds / maxSeconds) * 100)}%` }} />
                          </span>
                        </span>
                        {record.room_id && roomNames[record.room_id] && (
                          <span className="hidden sm:block text-[13px] truncate max-w-[180px]" style={{ color: "var(--color-text-secondary)" }}>
                            {roomNames[record.room_id]}
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))
          )}
        </div>

        {/* Month calendar */}
        <aside className="min-w-0">
          <section className="card rise rise-2 p-5 lg:sticky lg:top-2" aria-label="Calendar">
            <div className="flex items-center justify-between mb-4">
              <h2>{month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</h2>
              <div className="flex gap-1">
                <button
                  className="icon-btn !w-8 !h-8"
                  aria-label="Previous month"
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  className="icon-btn !w-8 !h-8"
                  aria-label="Next month"
                  onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
                <span key={d} className="text-[12px] pb-2" style={{ color: "var(--color-text-muted)" }}>{d}</span>
              ))}
              {cells.map((d, i) => {
                if (!d) return <span key={`e${i}`} />;
                const secs = byDay.get(key(d)) ?? 0;
                const isToday = key(d) === key(today);
                const strong = secs / monthMax > 0.5;
                return (
                  <span
                    key={key(d)}
                    title={secs ? `${formatDuration(secs)} focused` : undefined}
                    className="num aspect-square rounded-full flex items-center justify-center text-[13px]"
                    style={{
                      backgroundColor: isToday ? "var(--color-ink)" : secs ? (strong ? "var(--tile-lavender)" : "var(--color-hover-bg-md)") : "transparent",
                      color: isToday ? "var(--color-on-accent)" : secs ? "var(--color-text-primary)" : "var(--color-text-muted)",
                      fontWeight: secs || isToday ? 600 : 400,
                    }}
                  >
                    {d.getDate()}
                  </span>
                );
              })}
            </div>
            <div className="mt-4 flex items-center gap-4 text-[12px]" style={{ color: "var(--color-text-muted)" }}>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ backgroundColor: "var(--color-hover-bg-md)" }} />Some focus</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full" style={{ backgroundColor: "var(--tile-lavender)" }} />Your longest days</span>
            </div>
          </section>
        </aside>
      </div>
    </Page>
  );
}
