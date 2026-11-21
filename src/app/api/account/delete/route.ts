import { createClient, createAdminClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function DELETE() {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Use admin client to delete user data server-side (service-role, server only)
    const admin = createAdminClient();

    // Close all rooms owned by this user
    await admin
      .from("rooms")
      .update({ status: "closed" })
      .eq("owner_id", user.id);

    // Delete all user data (cascade will handle children, but be explicit)
    await admin.from("room_members").delete().eq("user_id", user.id);
    await admin.from("room_messages").delete().eq("user_id", user.id);
    await admin.from("study_goals").delete().eq("user_id", user.id);
    await admin.from("focus_records").delete().eq("user_id", user.id);
    await admin.from("member_sessions").delete().eq("user_id", user.id);
    await admin.from("profiles").delete().eq("id", user.id);

    // Delete the auth user
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error("Account deletion error:", err);
    return NextResponse.json(
      { error: err.message ?? "Failed to delete account" },
      { status: 500 }
    );
  }
}
