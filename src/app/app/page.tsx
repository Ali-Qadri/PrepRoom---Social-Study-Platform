import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ArrowUpRight, Compass, Target, Users, ChevronRight } from "lucide-react";
import { coverTile, formatDuration } from "@/lib/utils";
import { Page, SectionHeader, EmptyState } from "@/components/layout/Page";

function getGreeting(hour: number) {
  if (hour < 5)  return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function isoDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export default async function HomePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/onboarding");

  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setDate(now.getDate() - now.getDay());
  weekStart.setHours(0, 0, 0, 0);

  const [
    { data: weekRecords },
    { data: allSessions },
    { data: goals },
    { data: recentRoomMembers },
    { data: publicRooms },
  ] = await Promise.all([
    supabase
      .from("focus_records")
      .select("date, total_seconds")
      .eq("user_id", user.id)
      .gte("date", weekStart.toISOString().split("T")[0]),
    supabase
      .from("focus_records")
      .select("sessions_count")
      .eq("user_id", user.id),
    supabase
      .from("study_goals")
      .select("*")
      .eq("user_id", user.id)
      .neq("status", "completed")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("member_sessions")
      .select("room_id, rooms(id, name, subject, cover_theme)")
      .eq("user_id", user.id)
      .not("left_at", "is", null)
      .order("joined_at", { ascending: false })
      .limit(8),
    supabase
      .from("rooms")
      .select(`id, name, description, subject, mode, cover_theme, room_members(count)`)
      .eq("visibility", "public")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(4),
  ]);

  const weekFocusSeconds = (weekRecords ?? []).reduce((s, r) => s + (r.total_seconds ?? 0), 0);
  const completedSessions = (allSessions ?? []).reduce((s, r) => s + (r.sessions_count ?? 0), 0);
  const pendingGoals = goals ?? [];

  const seenIds = new Set<string>();
  const recentRooms: Array<{ id: string; name: string; subject: string; cover_theme: string }> = [];
  for (const ms of (recentRoomMembers ?? [])) {
    const r = ms.rooms as unknown as { id: string; name: string; subject: string; cover_theme: string } | null;
    if (r && !seenIds.has(r.id)) {
      seenIds.add(r.id);
      recentRooms.push(r);
    }
  }
  const heroRooms = recentRooms.slice(0, 3);
  const openRooms = publicRooms ?? [];

  /* This week, day by day */
  const byDate = new Map<string, number>();
  for (const r of weekRecords ?? []) byDate.set(r.date, (byDate.get(r.date) ?? 0) + (r.total_seconds ?? 0));
  const week = DAY_LABELS.map((label, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return { label, day: d.getDate(), seconds: byDate.get(isoDate(d)) ?? 0, isToday: i === now.getDay(), isFuture: i > now.getDay() };
  });
  const maxDay = Math.max(...week.map((d) => d.seconds), 1);

  const greeting = getGreeting(now.getHours());
  const monthLabel = now.toLocaleDateString("en-US", { month: "long", year: "numeric" });

  return (
    <Page>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* ── Left column ── */}
        <div className="min-w-0 flex flex-col gap-8">
          {/* Hero band */}
          <section
            className="panel-inverse rise relative overflow-hidden p-6 sm:p-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_auto] items-stretch"
            aria-labelledby="hero-title"
          >
            <div className="flex flex-col justify-between gap-8 min-w-0">
              <div>
                <p className="text-[15px]" style={{ color: "var(--color-on-inverse-muted)" }}>
                  {greeting}, {profile.username}
                </p>
                <h1
                  id="hero-title"
                  className="mt-3 max-w-[16ch]"
                  style={{ color: "var(--color-on-inverse)", fontSize: "clamp(28px, 3.4vw, 38px)", lineHeight: 1.12 }}
                >
                  {weekFocusSeconds > 0
                    ? <>You focused <span className="num">{formatDuration(weekFocusSeconds)}</span> this week</>
                    : "Pick a room and start your first session"}
                </h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/app/discover"
                  className="btn-primary"
                  style={{ backgroundColor: "var(--color-on-inverse)", borderColor: "var(--color-on-inverse)", color: "var(--color-inverse)" }}
                >
                  Find a room <ArrowUpRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/app/progress"
                  className="btn-ghost"
                  style={{ color: "var(--color-on-inverse)" }}
                >
                  View progress
                </Link>
              </div>
            </div>

            {heroRooms.length > 0 && (
              <div className="flex gap-3 overflow-x-auto scrollbar-none -mx-1 px-1 md:mx-0 md:px-0">
                {heroRooms.map((room, i) => (
                  <Link
                    key={room.id}
                    href={`/app/room/${room.id}`}
                    className={`rise rise-${i + 2} tile card-hover flex flex-col justify-between p-4 w-[150px] min-h-[188px] flex-shrink-0 focus-ring`}
                    style={{ backgroundColor: coverTile(room.cover_theme), color: "var(--color-text-primary)" }}
                  >
                    <span className="text-[13px] num" style={{ color: "var(--color-text-secondary)" }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="block font-semibold leading-snug line-clamp-3">{room.name}</span>
                      <span className="block mt-1.5 text-[13px] truncate" style={{ color: "var(--color-text-secondary)" }}>
                        {room.subject}
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* Statistics */}
          <section aria-labelledby="stats-title">
            <SectionHeader title={<span id="stats-title">Statistics</span>} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {[
                { value: weekFocusSeconds > 0 ? formatDuration(weekFocusSeconds) : "0m", label: "Focus time this week" },
                { value: String(completedSessions), label: "Sessions completed" },
                { value: String(pendingGoals.length), label: "Goals in progress" },
              ].map((s, i) => (
                <div key={s.label} className={`card rise rise-${i + 1} p-5`}>
                  <p className="num font-semibold" style={{ fontSize: 30, lineHeight: 1.1 }}>{s.value}</p>
                  <p className="mt-2 text-sm" style={{ color: "var(--color-text-secondary)" }}>{s.label}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Goals */}
          <section aria-labelledby="goals-title">
            <SectionHeader
              title={<span id="goals-title">Your goals</span>}
              action={<Link href="/app/goals" className="btn-ghost" style={{ minHeight: 34 }}>View all</Link>}
            />
            {pendingGoals.length === 0 ? (
              <EmptyState
                icon={<Target className="w-5 h-5" />}
                title="No goals yet"
                body="Write down what you want to finish. Goals follow you into every room."
                action={<Link href="/app/goals" className="btn-primary">Add a goal</Link>}
              />
            ) : (
              <ul className="card divide-y" style={{ borderColor: "var(--color-border)" }}>
                {pendingGoals.map((goal, i) => (
                  <li key={goal.id} className={`rise rise-${Math.min(i + 1, 5)}`} style={{ borderColor: "var(--color-border)" }}>
                    <Link href="/app/goals" className="flex items-center gap-4 px-5 py-4 hover-bg-row first:rounded-t-[20px] focus-ring">
                      <span
                        className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{ backgroundColor: goal.status === "in_progress" ? "var(--tile-butter)" : "var(--tile-stone)" }}
                        aria-hidden="true"
                      >
                        <Target className="w-[18px] h-[18px]" strokeWidth={1.75} />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block font-medium truncate">{goal.title}</span>
                        <span className="block text-[13px] mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                          {goal.status === "in_progress" ? "In progress" : "Not started"}
                        </span>
                      </span>
                      <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: "var(--color-text-muted)" }} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* ── Right column ── */}
        <aside className="min-w-0 flex flex-col gap-8">
          {/* This week */}
          <section className="card rise rise-2 p-5" aria-labelledby="week-title">
            <div className="flex items-center justify-between mb-5">
              <h2 id="week-title">This week</h2>
              <span className="text-[13px]" style={{ color: "var(--color-text-muted)" }}>{monthLabel}</span>
            </div>
            <ol className="grid grid-cols-7 gap-1.5 items-end">
              {week.map((d, i) => {
                const h = d.seconds > 0 ? Math.max(10, Math.round((d.seconds / maxDay) * 72)) : 4;
                return (
                  <li key={d.label} className="flex flex-col items-center gap-2" title={`${d.label}: ${d.seconds ? formatDuration(d.seconds) : "no focus"}`}>
                    <span className="h-[76px] w-full flex items-end justify-center">
                      <span
                        className="block w-[18px] rounded-full origin-bottom"
                        style={{
                          height: h,
                          backgroundColor: d.isToday ? "var(--color-ink)" : d.seconds > 0 ? "var(--tile-lavender)" : "var(--color-hover-bg-md)",
                          animation: `bar-rise var(--dur-med) var(--ease-out) ${i * 40}ms both`,
                        }}
                      />
                    </span>
                    <span className="text-[12px]" style={{ color: "var(--color-text-muted)" }}>{d.label.charAt(0)}</span>
                    <span
                      className="num text-[13px] w-8 h-8 rounded-full flex items-center justify-center font-medium"
                      style={{
                        backgroundColor: d.isToday ? "var(--color-ink)" : "transparent",
                        color: d.isToday ? "var(--color-on-accent)" : d.isFuture ? "var(--color-text-muted)" : "var(--color-text-primary)",
                      }}
                      aria-current={d.isToday ? "date" : undefined}
                    >
                      {d.day}
                    </span>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Open rooms */}
          <section aria-labelledby="open-title">
            <SectionHeader
              title={<span id="open-title">Open now</span>}
              action={<Link href="/app/discover" className="btn-ghost" style={{ minHeight: 34 }}>See all</Link>}
            />
            {openRooms.length === 0 ? (
              <EmptyState
                icon={<Compass className="w-5 h-5" />}
                title="No public rooms right now"
                body="Start one and others can join you."
                action={<Link href="/app/my-rooms" className="btn-primary">Create a room</Link>}
              />
            ) : (
              <ul className="flex flex-col gap-3">
                {openRooms.map((room, i) => {
                  const memberCount = (room.room_members as unknown as Array<{ count: number }>)?.[0]?.count ?? 0;
                  return (
                    <li key={room.id} className={`rise rise-${i + 2}`}>
                      <Link
                        href={`/app/room/${room.id}`}
                        className="card card-hover flex items-center gap-3 p-3 pr-4 focus-ring"
                      >
                        <span
                          className="w-12 h-12 rounded-[14px] flex items-center justify-center flex-shrink-0 font-semibold"
                          style={{ backgroundColor: coverTile(room.cover_theme) }}
                          aria-hidden="true"
                        >
                          {room.name.charAt(0).toUpperCase()}
                        </span>
                        <span className="flex-1 min-w-0">
                          <span className="block font-medium truncate">{room.name}</span>
                          <span className="block text-[13px] truncate capitalize" style={{ color: "var(--color-text-muted)" }}>
                            {room.subject}, {room.mode}
                          </span>
                        </span>
                        <span className="flex items-center gap-1 text-[13px] num" style={{ color: "var(--color-text-secondary)" }}>
                          <Users className="w-3.5 h-3.5" aria-hidden="true" />
                          <span className="sr-only">Members:</span>{memberCount}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </Page>
  );
}
