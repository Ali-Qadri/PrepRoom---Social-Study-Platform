import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { StudyRoom } from "@/components/room/StudyRoom";

export default async function RoomPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/onboarding");

  const { data: room } = await supabase
    .from("rooms")
    .select(`
      *,
      profiles!rooms_owner_id_fkey(id, username, avatar_url)
    `)
    .eq("id", id)
    .single();

  if (!room || room.status === "closed") notFound();

  // Check access for private rooms
  if (room.visibility === "private") {
    const { data: member } = await supabase
      .from("room_members")
      .select("id")
      .eq("room_id", id)
      .eq("user_id", user.id)
      .single();

    if (!member) {
      redirect(`/app/discover?error=private_room`);
    }
  }

  // Auto-join if not a member
  const { data: existingMember } = await supabase
    .from("room_members")
    .select("id, role")
    .eq("room_id", id)
    .eq("user_id", user.id)
    .single();

  if (!existingMember) {
    // Check capacity
    const { count } = await supabase
      .from("room_members")
      .select("*", { count: "exact", head: true })
      .eq("room_id", id);

    if ((count ?? 0) < room.capacity) {
      // If the user is the room owner, assign "owner" role
      const assignedRole = room.owner_id === user.id ? "owner" : "member";
      await supabase.from("room_members").insert({
        room_id: id,
        user_id: user.id,
        role: assignedRole,
      });
    }
  }

  // Record member session
  await supabase.from("member_sessions").insert({
    user_id: user.id,
    room_id: id,
    joined_at: new Date().toISOString(),
  });

  // Get active study session
  const { data: activeSession } = await supabase
    .from("study_sessions")
    .select("*")
    .eq("room_id", id)
    .in("status", ["focus", "break", "paused"])
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Get initial messages
  const { data: messages } = await supabase
    .from("room_messages")
    .select(`
      id, content, created_at, user_id,
      profiles(id, username, avatar_url)
    `)
    .eq("room_id", id)
    .order("created_at", { ascending: false })
    .limit(50);

  // Get announcement
  const { data: announcement } = await supabase
    .from("room_announcements")
    .select("*")
    .eq("room_id", id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Get user's active goal
  const { data: activeGoal } = await supabase
    .from("study_goals")
    .select("*")
    .eq("user_id", user.id)
    .eq("status", "in_progress")
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  // Owner always gets "owner" role, even if room_members entry is missing or stale
  const userRole = room.owner_id === user.id
    ? "owner"
    : (existingMember?.role ?? "member");

  return (
    <StudyRoom
      room={room as any}
      profile={profile}
      userRole={userRole as "owner" | "moderator" | "member"}
      activeSession={activeSession}
      initialMessages={(messages ?? []).reverse() as any}
      announcement={announcement}
      activeGoal={activeGoal}
    />
  );
}
