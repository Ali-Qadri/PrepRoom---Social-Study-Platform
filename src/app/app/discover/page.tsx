import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { DiscoverRoomsClient } from "./DiscoverRoomsClient";

export default async function DiscoverPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  const { data: rooms } = await supabase
    .from("rooms")
    .select(`
      id, name, description, subject, mode, capacity, cover_theme, created_at,
      owner_id,
      profiles!rooms_owner_id_fkey(username, avatar_url),
      room_members(count)
    `)
    .eq("visibility", "public")
    .eq("status", "active")
    .order("created_at", { ascending: false });

  return <DiscoverRoomsClient key={q ?? ""} initialRooms={rooms ?? []} userId={user.id} initialQuery={q ?? ""} />;
}
