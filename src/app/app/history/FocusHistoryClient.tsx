"use client";

import { useState, useMemo } from "react";
import { Clock, Calendar, Zap } from "lucide-react";
import { formatDuration } from "@/lib/utils";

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

export function FocusHistoryClient({ focusRecords, roomNames }: Props) {
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return focusRecords;
    const now = new Date();
    const days = filter === "7d" ? 7 : 30;
    const cutoff = new Date(now);
    cutoff.setDate(now.getDate() - days);
    cutoff.setHours(0, 0, 0, 0);
    return focusRecords.filter((r) => new Date(r.date) >= cutoff);
  }, [focusRecords, filter]);

  // Group by month
  const grouped = useMemo(() => {
    const groups: Record<string, FocusRecord[]> = {};
    for (const record of filtered) {
      const d = new Date(record.date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(record);
    }
    return Object.entries(groups).sort(([a], [b]) => b.localeCompare(a));
  }, [filtered]);

  const totalSeconds = filtered.reduce((s, r) => s + r.total_seconds, 0);
  const totalSessions = filtered.reduce((s, r) => s + r.sessions_count, 0);

  function formatMonthLabel(key: string) {
    const [y, m] = key.split("-");
    const date = new Date(parseInt(y), parseInt(m) - 1);
    return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }

  function formatDay(dateStr: string) {
    const d = new Date(dateStr);
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  }

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "All time" },
    { key: "30d", label: "30 days" },
    { key: "7d", label: "7 days" },
  ];

  return (
    <div
      className="max-w-2xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      <h1
        className="font-semibold tracking-tight mb-1"
        style={{ fontSize: "var(--text-page)" }}
      >
        Focus History
      </h1>
      <p
        className="mb-6"
        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
      >
        Every session, every minute. It all adds up.
      </p>

      {/* Summary stats */}
      <div
        className="flex items-center gap-3 mb-6 pb-5"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <span style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}>
            {formatDuration(totalSeconds)}
          </span>
          {" "}total focus
        </span>
        <span style={{ color: "var(--color-text-muted)" }}>·</span>
        <span style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}>
            {totalSessions}
          </span>
          {" "}sessions
        </span>
        <span style={{ color: "var(--color-text-muted)" }}>·</span>
        <span style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}>
          <span className="font-semibold" style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}>
            {filtered.length}
          </span>
          {" "}days
        </span>
      </div>

      {/* Filter tabs */}
      <div className="flex items-center gap-1 mb-6">
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className="px-2.5 py-1 transition-colors"
              style={{
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
                backgroundColor: active ? "var(--color-accent-muted)" : "transparent",
                color: active ? "var(--color-accent)" : "var(--color-text-secondary)",
                fontWeight: active ? 600 : 400,
              }}
              onMouseEnter={(e) => {
                if (!active) e.currentTarget.style.backgroundColor = "var(--color-hover-bg)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = active ? "var(--color-accent-muted)" : "transparent";
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Records grouped by month */}
      {grouped.length === 0 ? (
        <div
          className="py-16 text-center"
          style={{ color: "var(--color-text-muted)", fontSize: "var(--text-sm)" }}
        >
          No focus sessions yet. Start a timer in any room to begin tracking.
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(([monthKey, records]) => (
            <section key={monthKey}>
              <h2
                className="font-medium mb-3"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                {formatMonthLabel(monthKey)}
              </h2>
              <div>
                {records.map((record, i) => (
                  <div
                    key={record.id}
                    className="flex items-center gap-4 py-3 px-1 transition-colors"
                    style={{
                      borderBottom: i < records.length - 1 ? "1px solid var(--color-border)" : "none",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.backgroundColor = "var(--color-hover-bg)";
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.backgroundColor = "transparent";
                    }}
                  >
                    {/* Date */}
                    <div className="w-28 flex-shrink-0">
                      <span
                        className="font-medium"
                        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-primary)" }}
                      >
                        {formatDay(record.date)}
                      </span>
                    </div>

                    {/* Duration */}
                    <div className="flex items-center gap-1.5 w-24 flex-shrink-0">
                      <Clock
                        className="w-3 h-3 flex-shrink-0"
                        style={{ color: "var(--color-accent)" }}
                      />
                      <span
                        className="font-medium"
                        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-primary)" }}
                      >
                        {formatDuration(record.total_seconds)}
                      </span>
                    </div>

                    {/* Sessions */}
                    <div className="flex items-center gap-1.5 w-20 flex-shrink-0">
                      <Zap
                        className="w-3 h-3 flex-shrink-0"
                        style={{ color: "var(--color-text-muted)" }}
                      />
                      <span style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}>
                        {record.sessions_count} {record.sessions_count === 1 ? "session" : "sessions"}
                      </span>
                    </div>

                    {/* Room name if applicable */}
                    <div className="flex-1 min-w-0">
                      {record.room_id && roomNames[record.room_id] ? (
                        <span
                          className="truncate block"
                          style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
                        >
                          {roomNames[record.room_id]}
                        </span>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
