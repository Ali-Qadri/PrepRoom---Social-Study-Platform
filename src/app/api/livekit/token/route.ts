import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";
import { AccessToken } from "livekit-server-sdk";

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { roomId } = await req.json();
    if (!roomId || typeof roomId !== "string") {
      return NextResponse.json({ error: "roomId required" }, { status: 400 });
    }

    // Validate membership server-side — never trust the client
    const { data: member } = await supabase
      .from("room_members")
      .select("role")
      .eq("room_id", roomId)
      .eq("user_id", user.id)
      .single();

    if (!member) {
      return NextResponse.json({ error: "Not a room member" }, { status: 403 });
    }

    // Validate room exists and has voice enabled
    const { data: room } = await supabase
      .from("rooms")
      .select("mode, status")
      .eq("id", roomId)
      .single();

    if (!room || room.status === "closed") {
      return NextResponse.json({ error: "Room not found" }, { status: 404 });
    }

    if (room.mode !== "voice") {
      return NextResponse.json({ error: "Room does not have voice enabled" }, { status: 400 });
    }

    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;

    if (!apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "LiveKit is not configured on this server" },
        { status: 503 }
      );
    }

    // Get user's display name
    const { data: profile } = await supabase
      .from("profiles")
      .select("username, avatar_url")
      .eq("id", user.id)
      .single();

    const at = new AccessToken(apiKey, apiSecret, {
      identity: user.id,
      name: profile?.username ?? user.id,
      ttl: "4h",
    });

    at.addGrant({
      roomJoin: true,
      room: roomId,
      canPublish: true,
      canSubscribe: true,
      canPublishData: true,
    });

    const token = await at.toJwt();

    return NextResponse.json({
      token,
      url: process.env.NEXT_PUBLIC_LIVEKIT_URL,
    });
  } catch (err: any) {
    console.error("LiveKit token error:", err);
    return NextResponse.json(
      { error: "Failed to generate token" },
      { status: 500 }
    );
  }
}
