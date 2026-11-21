import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { FocusHistoryClient } from "./FocusHistoryClient";

export default async function FocusHistoryPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  // All focus records, most recent first
  const { data: focusRecords } = await supabase
    .from("focus_records")
    .select("*")
    .eq("user_id", user.id)
    .order("date", { ascending: false });

  // Room names for records that have room_id
  const roomIds = [...new Set((focusRecords ?? []).map((r: any) => r.room_id).filter(Boolean))];
  let rooms: Record<string, string> = {};
  if (roomIds.length > 0) {
    const { data: roomData } = await supabase
      .from("rooms")
      .select("id, name")
      .in("id", roomIds);
    rooms = (roomData ?? []).reduce((acc: Record<string, string>, r: any) => {
      acc[r.id] = r.name;
      return acc;
    }, {});
  }

  return (
    <FocusHistoryClient
      focusRecords={(focusRecords ?? []) as any}
      roomNames={rooms}
    />
  );
}
