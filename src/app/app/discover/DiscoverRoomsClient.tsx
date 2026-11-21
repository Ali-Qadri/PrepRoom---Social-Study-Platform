"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Plus, Users, Mic, X } from "lucide-react";
import { ROOM_SUBJECTS } from "@/lib/utils";
import { CreateRoomDialog } from "@/components/rooms/CreateRoomDialog";

const COVER_COLORS: Record<string, string> = {
  purple: "#7C3AED",
  blue:   "#2563EB",
  green:  "#059669",
  amber:  "#D97706",
  rose:   "#E11D48",
  slate:  "#475569",
};

function coverColor(themeId: string): string {
  return COVER_COLORS[themeId] ?? COVER_COLORS.blue;
}

type Room = {
  id: string;
  name: string;
  description: string | null;
  subject: string;
  mode: string;
  capacity: number;
  cover_theme: string;
  created_at: string;
  owner_id: string;
  profiles: { username: string; avatar_url: string | null } | null;
  room_members: Array<{ count: number }>;
};

/* ── Single room row ── */
function RoomRow({ room }: { room: Room }) {
  const memberCount = room.room_members?.[0]?.count ?? 0;
  const color = coverColor(room.cover_theme);
  const full = memberCount >= room.capacity;

  return (
    <div
      className="flex items-center gap-4 py-3 px-4 transition-colors duration-100 group"
      style={{
        borderBottom: "1px solid var(--color-border)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "var(--color-hover-bg)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "transparent";
      }}
    >
      {/* Color accent bar */}
      <div
        className="w-[3px] h-8 flex-shrink-0"
        style={{ backgroundColor: color, borderRadius: "var(--radius-sm)" }}
      />

      {/* Room name + description */}
      <div className="flex-1 min-w-0">
        <p
          className="font-medium truncate"
          style={{ fontSize: "var(--text-body)", color: "var(--color-text-primary)" }}
        >
          {room.name}
        </p>
        {room.description && (
          <p
            className="truncate mt-0.5"
            style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
          >
            {room.description}
          </p>
        )}
      </div>

      {/* Subject */}
      <span
        className="hidden md:block w-32 truncate text-right flex-shrink-0"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}
      >
        {room.subject}
      </span>

      {/* Host */}
      <div className="hidden lg:flex items-center gap-1.5 w-28 flex-shrink-0">
        {room.profiles && (
          <>
            <img
              src={room.profiles.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${room.profiles.username}`}
              alt={room.profiles.username}
              className="w-4 h-4 flex-shrink-0"
              style={{ borderRadius: "var(--radius-sm)" }}
            />
            <span
              className="truncate"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              {room.profiles.username}
            </span>
          </>
        )}
      </div>

      {/* Members / capacity */}
      <span
        className="flex items-center gap-1 w-16 flex-shrink-0 justify-end"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
      >
        <Users className="w-3 h-3" />
        {memberCount}/{room.capacity}
      </span>

      {/* Mode */}
      <span
        className="hidden sm:flex items-center gap-1 w-20 flex-shrink-0 justify-end capitalize"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
      >
        {room.mode === "voice" && <Mic className="w-3 h-3" />}
        {room.mode}
      </span>

      {/* Join */}
      <Link href={`/app/room/${room.id}`} className="flex-shrink-0 ml-2">
        <button
          className={full ? "btn-secondary" : "btn-primary"}
          disabled={full}
          style={{
            padding: "4px 14px",
            fontSize: "var(--text-xs)",
            borderRadius: "var(--radius-sm)",
            opacity: full ? 0.5 : 1,
            cursor: full ? "not-allowed" : "pointer",
          }}
        >
          {full ? "Full" : "Join"}
        </button>
      </Link>
    </div>
  );
}

export function DiscoverRoomsClient({
  initialRooms,
  userId,
}: {
  initialRooms: Room[];
  userId: string;
}) {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("All");
  const [mode, setMode] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);

  const isFiltering = !!(search || subject !== "All" || mode !== "All");

  const filtered = useMemo(() => {
    return initialRooms.filter((room) => {
      const memberCount = room.room_members?.[0]?.count ?? 0;
      if (
        search &&
        !room.name.toLowerCase().includes(search.toLowerCase()) &&
        !room.description?.toLowerCase().includes(search.toLowerCase())
      )
        return false;
      if (subject !== "All" && room.subject !== subject) return false;
      if (mode !== "All" && room.mode !== mode.toLowerCase()) return false;
      if (memberCount >= room.capacity) return false;
      return true;
    });
  }, [initialRooms, search, subject, mode]);

  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    initialRooms.forEach((r) => {
      counts[r.subject] = (counts[r.subject] ?? 0) + 1;
    });
    return counts;
  }, [initialRooms]);

  function clearFilters() {
    setSearch("");
    setSubject("All");
    setMode("All");
  }

  const displayRooms = isFiltering
    ? filtered
    : initialRooms.filter((r) => (r.room_members?.[0]?.count ?? 0) < r.capacity);

  return (
    <div
      className="flex flex-col h-full overflow-y-auto"
      style={{ color: "var(--color-text-primary)" }}
    >
      {/* ── Page header ── */}
      <div className="px-6 pt-8 pb-5 flex-shrink-0">
        <div className="flex items-center justify-between gap-4 max-w-5xl">
          <h1
            className="font-semibold tracking-tight"
            style={{ fontSize: "var(--text-page)" }}
          >
            Discover
          </h1>
          <button
            onClick={() => setCreateOpen(true)}
            className="btn-primary flex items-center gap-1.5"
            style={{
              padding: "6px 14px",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            New room
          </button>
        </div>
        <p
          className="mt-1"
          style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
        >
          Find a room, or start one for your subject.
        </p>
      </div>

      {/* ── Filter row ── */}
      <div
        className="px-6 pb-4 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <div className="flex items-center gap-3 max-w-5xl flex-wrap">
          {/* Search */}
          <div className="relative flex-shrink-0" style={{ width: "200px" }}>
            <Search
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 pointer-events-none"
              style={{ color: "var(--color-text-muted)" }}
            />
            <input
              placeholder="Search rooms…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-8 pl-8 pr-3 outline-none"
              style={{
                fontSize: "var(--text-xs)",
                backgroundColor: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "var(--radius-sm)",
                color: "var(--color-text-primary)",
              }}
              onFocus={(e) =>
                (e.currentTarget.style.borderColor = "rgba(13,148,136,0.5)")
              }
              onBlur={(e) =>
                (e.currentTarget.style.borderColor = "var(--color-border)")
              }
            />
          </div>

          {/* Divider */}
          <div
            className="w-px h-5 flex-shrink-0"
            style={{ backgroundColor: "var(--color-border)" }}
          />

          {/* Subject tabs — compact inline */}
          <div className="flex items-center gap-1 overflow-x-auto flex-1 min-w-0 no-scrollbar">
            {["All", ...ROOM_SUBJECTS].map((s) => {
              const active = subject === s;
              const count = s === "All" ? initialRooms.length : (subjectCounts[s] ?? 0);
              return (
                <button
                  key={s}
                  onClick={() => setSubject(s)}
                  className="flex-shrink-0 px-2.5 py-1 transition-colors duration-100 whitespace-nowrap"
                  style={{
                    fontSize: "var(--text-xs)",
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: active
                      ? "var(--color-accent-muted)"
                      : "transparent",
                    color: active
                      ? "var(--color-accent)"
                      : "var(--color-text-secondary)",
                    fontWeight: active ? 600 : 400,
                  }}
                  onMouseEnter={(e) => {
                    if (!active)
                      e.currentTarget.style.backgroundColor =
                        "var(--color-hover-bg)";
                  }}
                  onMouseLeave={(e) => {
                    if (!active)
                      e.currentTarget.style.backgroundColor = "transparent";
                  }}
                >
                  {s}
                  {count > 0 && (
                    <span
                      className="ml-1"
                      style={{
                        fontSize: "11px",
                        color: active
                          ? "var(--color-accent)"
                          : "var(--color-text-muted)",
                        opacity: 0.7,
                      }}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Mode text tabs */}
          <div
            className="w-px h-5 flex-shrink-0"
            style={{ backgroundColor: "var(--color-border)" }}
          />
          {["All", "Silent", "Discussion", "Voice"].map((m) => {
            const active = mode === m;
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className="flex-shrink-0 px-2 py-1 transition-colors duration-100"
                style={{
                  fontSize: "var(--text-xs)",
                  borderRadius: "var(--radius-sm)",
                  backgroundColor: active
                    ? "var(--color-accent-muted)"
                    : "transparent",
                  color: active
                    ? "var(--color-accent)"
                    : "var(--color-text-secondary)",
                  fontWeight: active ? 600 : 400,
                }}
                onMouseEnter={(e) => {
                  if (!active)
                    e.currentTarget.style.backgroundColor =
                      "var(--color-hover-bg)";
                }}
                onMouseLeave={(e) => {
                  if (!active)
                    e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                {m === "Voice" && <Mic className="w-3 h-3 inline mr-1" />}
                {m === "All" ? "All modes" : m}
              </button>
            );
          })}

          {isFiltering && (
            <button
              onClick={clearFilters}
              className="flex items-center gap-1 px-2 py-1 flex-shrink-0 transition-colors"
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-text-muted)",
                borderRadius: "var(--radius-sm)",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.backgroundColor = "var(--color-hover-bg)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.backgroundColor = "transparent")
              }
            >
              <X className="w-3 h-3" />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* ── Room list ── */}
      <div className="flex-1 min-h-0">
        {displayRooms.length > 0 ? (
          <div className="max-w-5xl">
            {/* Column headers */}
            <div
              className="flex items-center gap-4 py-2 px-4"
              style={{
                fontSize: "11px",
                fontWeight: 500,
                color: "var(--color-text-muted)",
                textTransform: "uppercase" as const,
                letterSpacing: "0.05em",
                borderBottom: "1px solid var(--color-border)",
              }}
            >
              <div className="w-[3px] flex-shrink-0" />
              <div className="flex-1 min-w-0">Room</div>
              <span className="hidden md:block w-32 text-right flex-shrink-0">
                Subject
              </span>
              <span className="hidden lg:block w-28 flex-shrink-0">Host</span>
              <span className="w-16 text-right flex-shrink-0">Size</span>
              <span className="hidden sm:block w-20 text-right flex-shrink-0">
                Mode
              </span>
              <span className="w-16 ml-2 flex-shrink-0" />
            </div>

            {/* Room rows */}
            {displayRooms.map((room) => (
              <RoomRow key={room.id} room={room} />
            ))}

            {/* Result count */}
            {isFiltering && (
              <div
                className="py-3 px-4"
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--color-text-muted)",
                }}
              >
                {filtered.length} result{filtered.length !== 1 ? "s" : ""}
              </div>
            )}
          </div>
        ) : isFiltering ? (
          /* No results */
          <div className="px-6 py-16 text-center max-w-md mx-auto">
            <p
              className="font-medium"
              style={{ fontSize: "var(--text-body)", color: "var(--color-text-primary)" }}
            >
              No rooms match your filters
            </p>
            <p
              className="mt-1"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              Try different subjects or modes, or start a new room.
            </p>
            <div className="flex gap-2 justify-center mt-4">
              <button
                onClick={clearFilters}
                className="btn-secondary"
                style={{
                  padding: "6px 14px",
                  fontSize: "var(--text-xs)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                Clear filters
              </button>
              <button
                onClick={() => setCreateOpen(true)}
                className="btn-primary"
                style={{
                  padding: "6px 14px",
                  fontSize: "var(--text-xs)",
                  borderRadius: "var(--radius-sm)",
                }}
              >
                Create a room
              </button>
            </div>
          </div>
        ) : (
          /* Empty state */
          <div className="px-6 py-16 text-center max-w-md mx-auto">
            <p
              className="font-semibold"
              style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}
            >
              No study rooms yet
            </p>
            <p
              className="mt-1"
              style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
            >
              Be the first to create a room and invite others.
            </p>
            <button
              onClick={() => setCreateOpen(true)}
              className="btn-primary flex items-center gap-1.5 mx-auto mt-5"
              style={{
                padding: "6px 16px",
                fontSize: "var(--text-xs)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <Plus className="w-3.5 h-3.5" />
              Create the first room
            </button>
          </div>
        )}
      </div>

      <CreateRoomDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        userId={userId}
      />
    </div>
  );
}
