"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Plus, Users, Mic, MessageSquare, VolumeX, X, Compass } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ROOM_SUBJECTS, coverTile } from "@/lib/utils";
import { CreateRoomDialog } from "@/components/rooms/CreateRoomDialog";
import { Page, PageHeader, EmptyState } from "@/components/layout/Page";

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

const MODES = [
  { id: "All", label: "All modes", icon: null },
  { id: "Silent", label: "Silent", icon: VolumeX },
  { id: "Discussion", label: "Discussion", icon: MessageSquare },
  { id: "Voice", label: "Voice", icon: Mic },
];

function ModeIcon({ mode }: { mode: string }) {
  const m = MODES.find((x) => x.id.toLowerCase() === mode);
  if (!m?.icon) return null;
  return <m.icon className="w-3.5 h-3.5" aria-hidden="true" />;
}

function RoomCard({ room }: { room: Room }) {
  const memberCount = room.room_members?.[0]?.count ?? 0;
  const full = memberCount >= room.capacity;

  return (
    <Link
      href={full ? "#" : `/app/room/${room.id}`}
      aria-disabled={full || undefined}
      onClick={(e) => { if (full) e.preventDefault(); }}
      className="card card-hover group flex flex-col p-2 h-full focus-ring"
    >
      <div
        className="rounded-[14px] p-4 flex flex-col justify-between min-h-[132px]"
        style={{ backgroundColor: coverTile(room.cover_theme) }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="tag truncate">{room.subject}</span>
          <span className="tag capitalize flex-shrink-0">
            <ModeIcon mode={room.mode} />
            {room.mode}
          </span>
        </div>
        <h3 className="mt-6 text-[17px] leading-snug line-clamp-2">{room.name}</h3>
      </div>

      <div className="px-3 pt-3 pb-2 flex-1 flex flex-col">
        {room.description ? (
          <p className="text-sm line-clamp-2" style={{ color: "var(--color-text-secondary)" }}>
            {room.description}
          </p>
        ) : (
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>No description</p>
        )}

        <div className="mt-auto pt-4 flex items-center gap-3">
          {room.profiles && (
            <span className="flex items-center gap-2 min-w-0">
              <img
                src={room.profiles.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(room.profiles.username)}`}
                alt=""
                className="w-6 h-6 rounded-full flex-shrink-0"
                style={{ backgroundColor: "var(--tile-stone)" }}
              />
              <span className="text-[13px] truncate" style={{ color: "var(--color-text-secondary)" }}>
                {room.profiles.username}
              </span>
            </span>
          )}
          <span className="ml-auto flex items-center gap-1 text-[13px] num flex-shrink-0" style={{ color: "var(--color-text-secondary)" }}>
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            {memberCount}/{room.capacity}
          </span>
          <span
            className={full ? "btn-secondary" : "btn-primary"}
            style={{ minHeight: 34, padding: "0 14px", fontSize: 13 }}
            aria-hidden="true"
          >
            {full ? "Full" : "Join"}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function DiscoverRoomsClient({
  initialRooms,
  userId,
  initialQuery = "",
}: {
  initialRooms: Room[];
  userId: string;
  initialQuery?: string;
}) {
  const [search, setSearch] = useState(initialQuery);
  const [subject, setSubject] = useState("All");
  const [mode, setMode] = useState("All");
  const [createOpen, setCreateOpen] = useState(false);

  const isFiltering = !!(search || subject !== "All" || mode !== "All");

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return initialRooms.filter((room) => {
      const memberCount = room.room_members?.[0]?.count ?? 0;
      if (
        q &&
        !room.name.toLowerCase().includes(q) &&
        !room.description?.toLowerCase().includes(q) &&
        !room.subject.toLowerCase().includes(q)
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

  return (
    <Page>
      <PageHeader
        title="Discover"
        description="Find a room for your subject, or start your own."
        actions={
          <button onClick={() => setCreateOpen(true)} className="btn-primary">
            <Plus className="w-4 h-4" /> New room
          </button>
        }
      />

      {/* Filters */}
      <div className="rise rise-1 flex flex-col gap-3 mb-8">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-[300px]">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
              style={{ color: "var(--color-text-muted)" }}
              aria-hidden="true"
            />
            <label htmlFor="discover-search" className="sr-only">Search rooms</label>
            <input
              id="discover-search"
              placeholder="Search rooms"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input-base"
              style={{ paddingLeft: 42, borderRadius: "var(--radius-pill)" }}
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-full" style={{ backgroundColor: "var(--color-sunken)" }} role="group" aria-label="Mode">
            {MODES.map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  aria-pressed={active}
                  className="relative h-9 px-3.5 rounded-full text-[13px] font-medium flex items-center gap-1.5"
                  style={{ color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}
                >
                  {active && (
                    <motion.span
                      layoutId="mode-pill"
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: "var(--color-surface)", boxShadow: "var(--shadow-card)" }}
                      transition={{ type: "spring", stiffness: 500, damping: 40 }}
                    />
                  )}
                  {m.icon && <m.icon className="relative w-3.5 h-3.5" aria-hidden="true" />}
                  <span className="relative">{m.label}</span>
                </button>
              );
            })}
          </div>
          {isFiltering && (
            <button onClick={clearFilters} className="btn-ghost" style={{ minHeight: 36 }}>
              <X className="w-4 h-4" /> Clear
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none -mx-5 px-5 md:mx-0 md:px-0" role="group" aria-label="Subject">
          {["All", ...ROOM_SUBJECTS].map((s) => {
            const count = s === "All" ? initialRooms.length : (subjectCounts[s] ?? 0);
            return (
              <button
                key={s}
                onClick={() => setSubject(s)}
                aria-pressed={subject === s}
                className="chip flex-shrink-0"
              >
                {s}
                {count > 0 && <span className="num opacity-60">{count}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Rooms */}
      {filtered.length > 0 ? (
        <>
          <motion.ul layout className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence initial={false}>
              {filtered.map((room, i) => (
                <motion.li
                  key={room.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ duration: 0.25, delay: Math.min(i, 8) * 0.03 }}
                >
                  <RoomCard room={room} />
                </motion.li>
              ))}
            </AnimatePresence>
          </motion.ul>
          {isFiltering && (
            <p className="mt-6 text-[13px] num" style={{ color: "var(--color-text-muted)" }}>
              {filtered.length} room{filtered.length !== 1 ? "s" : ""} found
            </p>
          )}
        </>
      ) : isFiltering ? (
        <EmptyState
          icon={<Search className="w-5 h-5" />}
          title="No rooms match these filters"
          body="Try another subject or mode, or start a room yourself."
          action={
            <div className="flex gap-2">
              <button onClick={clearFilters} className="btn-secondary">Clear filters</button>
              <button onClick={() => setCreateOpen(true)} className="btn-primary">Create a room</button>
            </div>
          }
        />
      ) : (
        <EmptyState
          icon={<Compass className="w-5 h-5" />}
          title="No open rooms yet"
          body="Create the first one and invite your classmates."
          action={
            <button onClick={() => setCreateOpen(true)} className="btn-primary">
              <Plus className="w-4 h-4" /> Create a room
            </button>
          }
        />
      )}

      <CreateRoomDialog open={createOpen} onClose={() => setCreateOpen(false)} userId={userId} />
    </Page>
  );
}
