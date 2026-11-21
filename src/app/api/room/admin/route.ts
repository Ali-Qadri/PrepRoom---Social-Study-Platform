import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

/**
 * Room admin actions: kick and mute members.
 * All actions are validated server-side — only owner/moderator can execute.
 */
export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const { action, roomId, targetUserId } = body as {
      action: "kick" | "mute" | "unmute";
      roomId: string;
      targetUserId: string;
    };

    if (!action || !roomId || !targetUserId) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Prevent self-action
    if (targetUserId === user.id) {
      return NextResponse.json(
        { error: "Cannot perform this action on yourself" },
        { status: 400 }
      );
    }

    // Validate caller is owner or moderator of this room
    const { data: callerMember } = await supabase
      .from("room_members")
      .select("role")
      .eq("room_id", roomId)
      .eq("user_id", user.id)
      .single();

    if (
      !callerMember ||
      (callerMember.role !== "owner" && callerMember.role !== "moderator")
    ) {
      return NextResponse.json(
        { error: "Only room owners and moderators can perform this action" },
        { status: 403 }
      );
    }

    // Validate target is a member of this room
    const { data: targetMember } = await supabase
      .from("room_members")
      .select("role")
      .eq("room_id", roomId)
      .eq("user_id", targetUserId)
      .single();

    if (!targetMember) {
      return NextResponse.json(
        { error: "Target user is not a member of this room" },
        { status: 404 }
      );
    }

    // Cannot kick/mute the owner
    if (targetMember.role === "owner") {
      return NextResponse.json(
        { error: "Cannot perform this action on the room owner" },
        { status: 403 }
      );
    }

    // Moderators cannot kick/mute other moderators
    if (
      callerMember.role === "moderator" &&
      targetMember.role === "moderator"
    ) {
      return NextResponse.json(
        { error: "Moderators cannot perform this action on other moderators" },
        { status: 403 }
      );
    }

    switch (action) {
      case "kick": {
        // Remove from room_members
        const { error } = await supabase
          .from("room_members")
          .delete()
          .eq("room_id", roomId)
          .eq("user_id", targetUserId);

        if (error) throw error;

        return NextResponse.json({ success: true, action: "kicked" });
      }

      case "mute": {
        const { error } = await supabase
          .from("room_members")
          .update({ muted: true } as any)
          .eq("room_id", roomId)
          .eq("user_id", targetUserId);

        if (error) throw error;

        return NextResponse.json({ success: true, action: "muted" });
      }

      case "unmute": {
        const { error } = await supabase
          .from("room_members")
          .update({ muted: false } as any)
          .eq("room_id", roomId)
          .eq("user_id", targetUserId);

        if (error) throw error;

        return NextResponse.json({ success: true, action: "unmuted" });
      }

      default:
        return NextResponse.json(
          { error: "Invalid action" },
          { status: 400 }
        );
    }
  } catch (err: any) {
    console.error("Room admin action error:", err);
    return NextResponse.json(
      { error: err.message ?? "Failed to perform action" },
      { status: 500 }
    );
  }
}
