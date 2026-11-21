import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Users, Lock, Mic, Settings } from "lucide-react";
import { CreateRoomDialog } from "@/components/rooms/CreateRoomDialog";

const DUMMY_OWNED = [
  { id: "do1", name: "Organic Chemistry Finals", subject: "Chemistry", cover_theme: "green", description: "Cramming for the final exam", visibility: "public", mode: "silent", capacity: 20, status: "active", room_members: [{ count: 6 }] },
  { id: "do2", name: "CS Algorithm Practice", subject: "Computer Science", cover_theme: "blue", description: "LeetCode grind sessions", visibility: "private", mode: "discussion", capacity: 10, status: "active", room_members: [{ count: 3 }] },
];

const DUMMY_JOINED = [
  { id: "dj1", name: "MCAT Study Group", subject: "Medicine", cover_theme: "rose", description: "Daily practice questions", visibility: "public", mode: "silent", capacity: 30, status: "active", room_members: [{ count: 18 }], userRole: "member" },
  { id: "dj2", name: "AP Physics Prep", subject: "Physics", cover_theme: "amber", description: null, visibility: "public", mode: "voice", capacity: 15, status: "active", room_members: [{ count: 9 }], userRole: "moderator" },
];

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

export default async function MyRoomsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: ownedRooms } = await supabase
    .from("rooms")
    .select("*, room_members(count)")
    .eq("owner_id", user.id)
    .neq("status", "closed")
    .order("created_at", { ascending: false });

  const { data: joinedMemberships } = await supabase
    .from("room_members")
    .select(`role, rooms(*, room_members(count))`)
    .eq("user_id", user.id)
    .neq("role", "owner");

  const joinedRoomsRaw = (joinedMemberships ?? [])
    .filter((m) => m.rooms && (m.rooms as any).status !== "closed")
    .map((m) => ({ ...(m.rooms as any), userRole: m.role }));

  const displayOwned = (ownedRooms && ownedRooms.length > 0) ? ownedRooms : DUMMY_OWNED;
  const displayJoined = joinedRoomsRaw.length > 0 ? joinedRoomsRaw : DUMMY_JOINED;

  return (
    <div
      className="max-w-3xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-1">
        <h1
          className="font-semibold tracking-tight"
          style={{ fontSize: "var(--text-page)" }}
        >
          My Rooms
        </h1>
        <CreateRoomDialog />
      </div>
      <p
        className="mb-8"
        style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
      >
        Rooms you own and rooms you've joined
      </p>

      {/* Owned rooms */}
      <section className="mb-10">
        <h2
          className="font-medium mb-3"
          style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}
        >
          Owned
          <span className="ml-1.5" style={{ color: "var(--color-text-muted)", fontWeight: 400 }}>
            {displayOwned.length}
          </span>
        </h2>

        <div style={{ borderTop: "1px solid var(--color-border)" }}>
          {displayOwned.map((room: any) => {
            const memberCount = (room.room_members as any)?.[0]?.count ?? 0;
            return (
              <RoomRow
                key={room.id}
                room={room}
                memberCount={memberCount}
                role="Owner"
                isOwner
              />
            );
          })}
        </div>
      </section>

      {/* Joined rooms */}
      <section>
        <h2
          className="font-medium mb-3"
          style={{ fontSize: "var(--text-section)", color: "var(--color-text-primary)" }}
        >
          Joined
          <span className="ml-1.5" style={{ color: "var(--color-text-muted)", fontWeight: 400 }}>
            {displayJoined.length}
          </span>
        </h2>

        <div style={{ borderTop: "1px solid var(--color-border)" }}>
          {displayJoined.map((room: any) => {
            const memberCount = room.room_members?.[0]?.count ?? 0;
            return (
              <RoomRow
                key={room.id}
                room={room}
                memberCount={memberCount}
                role={room.userRole === "moderator" ? "Mod" : "Member"}
                isOwner={false}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}

function RoomRow({
  room,
  memberCount,
  role,
  isOwner,
}: {
  room: any;
  memberCount: number;
  role: string;
  isOwner: boolean;
}) {
  const color = coverColor(room.cover_theme);

  return (
    <div
      className="flex items-center gap-4 py-3 px-2 transition-colors group"
      style={{ borderBottom: "1px solid var(--color-border)" }}
    >
      {/* Color bar */}
      <div
        className="w-[3px] h-8 flex-shrink-0"
        style={{ backgroundColor: color, borderRadius: "var(--radius-sm)" }}
      />

      {/* Name + description */}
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
        className="hidden md:block w-28 truncate text-right flex-shrink-0"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-secondary)" }}
      >
        {room.subject}
      </span>

      {/* Members */}
      <span
        className="flex items-center gap-1 w-14 flex-shrink-0 justify-end"
        style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
      >
        <Users className="w-3 h-3" />
        {memberCount}/{room.capacity}
      </span>

      {/* Mode indicators */}
      <div className="flex items-center gap-1 w-12 flex-shrink-0 justify-end">
        {room.visibility === "private" && (
          <Lock className="w-3 h-3" style={{ color: "var(--color-text-muted)" }} />
        )}
        {room.mode === "voice" && (
          <Mic className="w-3 h-3" style={{ color: "var(--color-text-muted)" }} />
        )}
      </div>

      {/* Role */}
      <span
        className="w-14 text-right flex-shrink-0"
        style={{
          fontSize: "var(--text-xs)",
          color: isOwner ? "var(--color-accent)" : "var(--color-text-muted)",
          fontWeight: isOwner ? 500 : 400,
        }}
      >
        {role}
      </span>

      {/* Actions */}
      <div className="flex items-center gap-1.5 flex-shrink-0 ml-1">
        <Link
          href={`/app/room/${room.id}`}
          className="btn-primary"
          style={{
            padding: "4px 12px",
            fontSize: "var(--text-xs)",
            borderRadius: "var(--radius-sm)",
            textDecoration: "none",
          }}
        >
          Enter
        </Link>
        {isOwner && (
          <Link
            href={`/app/room/${room.id}/settings`}
            className="p-1.5 transition-colors"
            style={{
              borderRadius: "var(--radius-sm)",
              color: "var(--color-text-muted)",
            }}
          >
            <Settings className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>
    </div>
  );
}
