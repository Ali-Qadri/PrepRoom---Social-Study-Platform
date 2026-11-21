import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Plus, ArrowRight, Users } from "lucide-react";
import { formatDuration } from "@/lib/utils";

function getGreeting(hour: number, name: string) {
  if (hour < 5)  return `Still up, ${name}?`;
  if (hour < 12) return `Good morning, ${name}`;
  if (hour < 17) return `Good afternoon, ${name}`;
  if (hour < 21) return `Good evening, ${name}`;
  return `Good evening, ${name}`;
}

const COVER_COLORS: Record<string, string> = {
  purple: "#7C3AED",
  blue:   "#2563EB",
  green:  "#059669",
  amber:  "#D97706",
  rose:   "#E11D48",
  slate:  "#475569",
};

function coverColor(theme: string): string {
  return COVER_COLORS[theme] ?? COVER_COLORS.blue;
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
      .select("total_seconds")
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
      .limit(5),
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

  const DUMMY_GOALS = [
    { id: "d1", title: "Finish Chapter 5 — Organic Chemistry", status: "in_progress" },
    { id: "d2", title: "Review calculus integration techniques", status: "in_progress" },
    { id: "d3", title: "Complete 3 practice exams this week", status: "pending" },
    { id: "d4", title: "Read 20 pages of research paper", status: "pending" },
  ];
  const DUMMY_ROOMS = [
    { id: "dr1", name: "Organic Chemistry Finals", subject: "Chemistry", cover_theme: "green" },
    { id: "dr2", name: "CS Algorithm Practice", subject: "Computer Science", cover_theme: "blue" },
    { id: "dr3", name: "MCAT Study Group", subject: "Medicine", cover_theme: "rose" },
  ];
  const DUMMY_PUBLIC = [
    { id: "dp1", name: "AP Physics Prep", description: "Working through AP Physics C problems", subject: "Physics", mode: "silent", cover_theme: "amber", room_members: [{ count: 12 }] },
    { id: "dp2", name: "Essay Writing Circle", description: "Peer review and timed writing", subject: "English", mode: "discussion", cover_theme: "slate", room_members: [{ count: 8 }] },
    { id: "dp3", name: "Linear Algebra Help", description: null, subject: "Mathematics", mode: "silent", cover_theme: "blue", room_members: [{ count: 5 }] },
    { id: "dp4", name: "GRE Verbal Prep", description: "Daily vocab and reading comp", subject: "Test Prep", mode: "silent", cover_theme: "rose", room_members: [{ count: 19 }] },
  ];

  const displayGoals = pendingGoals.length > 0 ? pendingGoals : DUMMY_GOALS;
  const displayRecent = recentRooms.length > 0 ? recentRooms : DUMMY_ROOMS;
  const displayPublic = (publicRooms?.length ?? 0) > 0 ? publicRooms! : DUMMY_PUBLIC;

  const displayWeekFocus = weekFocusSeconds || 5820;
  const displaySessions = completedSessions || 14;
  const displayGoalCount = pendingGoals.length || displayGoals.length;

  const greeting = getGreeting(now.getHours(), profile.username);
  const dateStr  = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <div style={{ color: "var(--color-text-primary)" }}>
      <div className="max-w-[640px] mx-auto px-6 pt-10 pb-16">

        {/* ── Header ── */}
        <header className="mb-10">
          <p
            className="mb-1"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            {dateStr}
          </p>
          <div className="flex items-end justify-between gap-4">
            <h1>{greeting}</h1>
            <Link href="/app/discover">
              <button className="btn-primary" style={{ fontSize: "var(--text-sm)" }}>
                <Plus className="w-3.5 h-3.5" />
                Study
              </button>
            </Link>
          </div>
        </header>

        {/* ── Inline stats ── */}
        <div
          className="flex items-baseline gap-6 pb-8 mb-8"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <div>
            <span
              className="font-bold tabular-nums"
              style={{ fontSize: "20px", color: "var(--color-focus)" }}
            >
              {formatDuration(displayWeekFocus) || "0m"}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              focus this week
            </span>
          </div>
          <div>
            <span className="font-bold tabular-nums" style={{ fontSize: "20px" }}>
              {displaySessions}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              sessions
            </span>
          </div>
          <div>
            <span className="font-bold tabular-nums" style={{ fontSize: "20px" }}>
              {displayGoalCount}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              active goals
            </span>
          </div>
        </div>

        {/* ── Goals ── */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 style={{ fontSize: "var(--text-section)" }}>Goals</h2>
            <Link
              href="/app/goals"
              className="flex items-center gap-1"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-accent)" }}
            >
              See all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div>
            {(displayGoals as any[]).slice(0, 4).map((goal: any, i: number) => (
              <div
                key={goal.id}
                className="flex items-center gap-3 py-2.5"
                style={{
                  borderBottom: i < Math.min((displayGoals as any[]).length, 4) - 1
                    ? "1px solid var(--color-border)"
                    : "none",
                }}
              >
                <div
                  className="w-[6px] h-[6px] flex-shrink-0"
                  style={{
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: goal.status === "in_progress"
                      ? "var(--color-goals)"
                      : "var(--color-text-muted)",
                  }}
                />
                <span style={{ fontSize: "var(--text-sm)" }}>{goal.title}</span>
              </div>
            ))}
          </div>
        </section>

        {/* ── Continue studying ── */}
        <section className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 style={{ fontSize: "var(--text-section)" }}>Continue</h2>
            <Link
              href="/app/my-rooms"
              className="flex items-center gap-1"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-accent)" }}
            >
              All rooms <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div>
            {(displayRecent as any[]).map((room: any, i: number) => (
              <div
                key={room.id}
                className="flex items-center gap-3 py-3"
                style={{
                  borderBottom: i < (displayRecent as any[]).length - 1
                    ? "1px solid var(--color-border)"
                    : "none",
                }}
              >
                <div
                  className="w-2 h-2 flex-shrink-0"
                  style={{
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: coverColor(room.cover_theme),
                  }}
                />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate" style={{ fontSize: "var(--text-sm)" }}>
                    {room.name}
                  </p>
                  <p style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}>
                    {room.subject}
                  </p>
                </div>
                <Link href={`/app/room/${room.id}`}>
                  <button className="btn-secondary" style={{ fontSize: "var(--text-xs)", padding: "4px 12px" }}>
                    Join
                  </button>
                </Link>
              </div>
            ))}
          </div>
        </section>

        {/* ── Discover ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 style={{ fontSize: "var(--text-section)" }}>Discover</h2>
            <Link
              href="/app/discover"
              className="flex items-center gap-1"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-accent)" }}
            >
              Browse all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          <div className="space-y-1">
            {(displayPublic as any[]).map((room: any) => {
              const memberCount = (room.room_members as unknown as Array<{ count: number }>)?.[0]?.count ?? 0;
              return (
                <div
                  key={room.id}
                  className="flex items-center gap-4 py-3 px-3 -mx-3 transition-colors hover-bg-row"
                  style={{ borderRadius: "var(--radius-md)" }}
                >
                  <div
                    className="w-1 h-8 flex-shrink-0"
                    style={{
                      borderRadius: "var(--radius-sm)",
                      backgroundColor: coverColor(room.cover_theme),
                    }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate" style={{ fontSize: "var(--text-sm)" }}>
                      {room.name}
                    </p>
                    <div
                      className="flex items-center gap-2 mt-0.5"
                      style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
                    >
                      <span>{room.subject}</span>
                      <span style={{ color: "var(--color-border-hover)" }}>·</span>
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {memberCount}
                      </span>
                      <span style={{ color: "var(--color-border-hover)" }}>·</span>
                      <span className="capitalize">{room.mode}</span>
                    </div>
                  </div>
                  <Link href={`/app/room/${room.id}`}>
                    <button className="btn-primary" style={{ fontSize: "var(--text-xs)", padding: "4px 12px" }}>
                      Join
                    </button>
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

      </div>
    </div>
  );
}
