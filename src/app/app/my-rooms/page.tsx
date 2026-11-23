import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Users, Lock, Mic, Settings, DoorOpen, ArrowUpRight } from "lucide-react";
import { CreateRoomButton } from "@/components/rooms/CreateRoomButton";
import { Page, PageHeader, SectionHeader, EmptyState } from "@/components/layout/Page";
import { coverTile } from "@/lib/utils";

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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const joinedRooms = (joinedMemberships ?? [] as any[])
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .filter((m: any) => m.rooms && m.rooms.status !== "closed")
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    .map((m: any) => ({ ...m.rooms, userRole: m.role }));

  const owned = ownedRooms ?? [];

  return (
    <Page>
      <PageHeader
        title="My rooms"
        description="Rooms you run and rooms you've joined."
        actions={<CreateRoomButton userId={user.id} />}
      />

      <section className="mb-12" aria-labelledby="owned-title">
        <SectionHeader title={<span id="owned-title">Yours <span className="num font-normal" style={{ color: "var(--color-text-muted)" }}>{owned.length}</span></span>} />
        {owned.length === 0 ? (
          <EmptyState
            icon={<DoorOpen className="w-5 h-5" />}
            title="You haven't made a room yet"
            body="A room gives you a shared timer, chat and goals. Invite friends or keep it private."
            action={<CreateRoomButton userId={user.id} label="Create a room" />}
          />
        ) : (
          <RoomGrid rooms={owned} isOwner />
        )}
      </section>

      <section aria-labelledby="joined-title">
        <SectionHeader title={<span id="joined-title">Joined <span className="num font-normal" style={{ color: "var(--color-text-muted)" }}>{joinedRooms.length}</span></span>} />
        {joinedRooms.length === 0 ? (
          <EmptyState
            icon={<Users className="w-5 h-5" />}
            title="No joined rooms"
            body="Rooms you join from Discover show up here."
            action={<Link href="/app/discover" className="btn-secondary">Browse rooms</Link>}
          />
        ) : (
          <RoomGrid rooms={joinedRooms} />
        )}
      </section>
    </Page>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function RoomGrid({ rooms, isOwner = false }: { rooms: any[]; isOwner?: boolean }) {
  return (
    <ul className="grid gap-5 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
      {rooms.map((room, i) => {
        const memberCount = room.room_members?.[0]?.count ?? 0;
        const role = isOwner ? "Owner" : room.userRole === "moderator" ? "Moderator" : "Member";
        return (
          <li key={room.id} className={`rise rise-${Math.min(i + 1, 5)}`}>
            <article className="card card-hover relative flex flex-col p-2 h-full">
              <div
                className="rounded-[14px] p-4 min-h-[120px] flex flex-col justify-between"
                style={{ backgroundColor: coverTile(room.cover_theme) }}
              >
                <div className="flex items-center gap-2">
                  <span className="tag">{role}</span>
                  {room.visibility === "private" && (
                    <span className="tag"><Lock className="w-3 h-3" aria-hidden="true" />Private</span>
                  )}
                  {room.mode === "voice" && (
                    <span className="tag"><Mic className="w-3 h-3" aria-hidden="true" />Voice</span>
                  )}
                </div>
                <h3 className="mt-5 text-[17px] leading-snug line-clamp-2">{room.name}</h3>
              </div>
              <div className="px-3 pt-3 pb-2 flex items-center gap-2">
                <span className="text-[13px] truncate" style={{ color: "var(--color-text-secondary)" }}>{room.subject}</span>
                <span className="ml-auto flex items-center gap-1 text-[13px] num" style={{ color: "var(--color-text-secondary)" }}>
                  <Users className="w-3.5 h-3.5" aria-hidden="true" />{memberCount}/{room.capacity}
                </span>
                {isOwner && (
                  <Link
                    href={`/app/room/${room.id}/settings`}
                    className="icon-btn relative z-10 !w-[34px] !h-[34px]"
                    aria-label={`Settings for ${room.name}`}
                  >
                    <Settings className="w-4 h-4" />
                  </Link>
                )}
                <Link
                  href={`/app/room/${room.id}`}
                  className="btn-primary relative z-10"
                  style={{ minHeight: 34, padding: "0 14px", fontSize: 13 }}
                >
                  Enter <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </article>
          </li>
        );
      })}
    </ul>
  );
}
