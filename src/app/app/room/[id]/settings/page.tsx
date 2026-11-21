import { createClient } from "@/lib/supabase/server";
import { redirect, notFound } from "next/navigation";
import { RoomSettingsClient } from "./RoomSettingsClient";

export default async function RoomSettingsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: room } = await supabase
    .from("rooms")
    .select("*")
    .eq("id", id)
    .single();

  if (!room) notFound();

  // Only owner or moderator can access settings
  const { data: member } = await supabase
    .from("room_members")
    .select("role")
    .eq("room_id", id)
    .eq("user_id", user.id)
    .single();

  if (!member || (member.role !== "owner" && member.role !== "moderator")) {
    redirect(`/app/room/${id}`);
  }

  // Get all members with profiles
  const { data: members } = await supabase
    .from("room_members")
    .select("*, profiles(id, username, avatar_url)")
    .eq("room_id", id);

  return (
    <RoomSettingsClient
      room={room as any}
      currentUserId={user.id}
      currentUserRole={member.role as "owner" | "moderator"}
      members={(members ?? []) as any}
    />
  );
}
