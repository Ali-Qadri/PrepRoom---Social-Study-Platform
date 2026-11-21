"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { RoomTimer } from "./RoomTimer";
import { RoomPresence } from "./RoomPresence";
import { RoomChat } from "./RoomChat";
import { RoomGoals } from "./RoomGoals";
import { RoomHeader } from "./RoomHeader";
import { RoomVoice } from "./RoomVoice";
import { LofiPlayer } from "./LofiPlayer";
import { AnimatePresence, motion } from "framer-motion";
import { MoreHorizontal, VolumeX, Volume2, UserMinus } from "lucide-react";
import type { Room, Profile, StudySession, RoomMessage, StudyGoal, PresenceUser } from "@/lib/supabase/types";
import type { RealtimeChannel } from "@supabase/supabase-js";

type RoomAnnouncement = {
  id: string;
  content: string;
  created_at: string;
};

type Panel = "chat" | "goals" | "people" | "voice";

interface StudyRoomProps {
  room: Room & { profiles: { id: string; username: string; avatar_url: string | null } };
  profile: Profile;
  userRole: "owner" | "moderator" | "member";
  activeSession: StudySession | null;
  initialMessages: (RoomMessage & { profiles: { id: string; username: string; avatar_url: string | null } })[];
  announcement: RoomAnnouncement | null;
  activeGoal: StudyGoal | null;
}

export function StudyRoom({
  room,
  profile,
  userRole,
  activeSession,
  initialMessages,
  announcement,
  activeGoal,
}: StudyRoomProps) {
  const supabase = createClient();
  const [session, setSession] = useState<StudySession | null>(activeSession);
  const [members, setMembers] = useState<PresenceUser[]>([]);
  const [messages, setMessages] = useState(initialMessages);
  const [activePanel, setActivePanel] = useState<Panel>(
    room.mode === "voice" ? "voice" : "chat"
  );
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [showAnnouncement, setShowAnnouncement] = useState(!!announcement);
  const [adminMenuOpen, setAdminMenuOpen] = useState<string | null>(null);
  const [mutedUsers, setMutedUsers] = useState<Set<string>>(new Set());
  const [adminActionLoading, setAdminActionLoading] = useState(false);
  const [lofiTrackId, setLofiTrackId] = useState<string | null>(null);
  const [lofiPlaying, setLofiPlaying] = useState(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
  const presenceChannelRef = useRef<RealtimeChannel | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const adminMenuRef = useRef<HTMLDivElement | null>(null);

  const isOwnerOrMod = userRole === "owner" || userRole === "moderator";

  // Build presence payload for current user
  const myPresence: PresenceUser = {
    user_id: profile.id,
    username: profile.username,
    avatar_url: profile.avatar_url,
    status: session?.status === "break" ? "break" : "studying",
    goal: activeGoal?.title ?? null,
    online_at: new Date().toISOString(),
  };

  // Fetch muted users on mount
  useEffect(() => {
    if (!isOwnerOrMod) return;
    const fetchMuted = async () => {
      const { data } = await supabase
        .from("room_members")
        .select("user_id, muted")
        .eq("room_id", room.id);
      if (data) {
        const muted = new Set<string>();
        data.forEach((m: any) => { if (m.muted) muted.add(m.user_id); });
        setMutedUsers(muted);
      }
    };
    fetchMuted();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, isOwnerOrMod]);

  // Close admin menu on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) {
        setAdminMenuOpen(null);
      }
    };
    if (adminMenuOpen) {
      document.addEventListener("mousedown", handleClick);
      return () => document.removeEventListener("mousedown", handleClick);
    }
  }, [adminMenuOpen]);

  // Set up realtime channels
  useEffect(() => {
    // Presence channel
    const presenceChannel = supabase.channel(`room:${room.id}:presence`, {
      config: { presence: { key: profile.id } },
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState<PresenceUser>();
        const online: PresenceUser[] = [];
        for (const presences of Object.values(state)) {
          if (presences.length > 0) online.push(presences[0] as unknown as PresenceUser);
        }
        setMembers(online);
      })
      .on("presence", { event: "join" }, ({ newPresences }) => {
        setMembers((prev) => {
          const ids = new Set(prev.map((m) => m.user_id));
          const toAdd = (newPresences as unknown as PresenceUser[]).filter((p) => !ids.has(p.user_id));
          return [...prev, ...toAdd];
        });
      })
      .on("presence", { event: "leave" }, ({ leftPresences }) => {
        const leftIds = new Set((leftPresences as unknown as PresenceUser[]).map((p) => p.user_id));
        setMembers((prev) => prev.filter((m) => !leftIds.has(m.user_id)));
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track(myPresence);
        }
      });

    presenceChannelRef.current = presenceChannel;

    // Broadcast channel for timer events + typing
    const broadcastChannel = supabase.channel(`room:${room.id}:events`);

    broadcastChannel
      .on("broadcast", { event: "timer_update" }, ({ payload }) => {
        setSession(payload.session as StudySession);
      })
      .on("broadcast", { event: "typing_start" }, ({ payload }) => {
        setTypingUsers((prev) => {
          if (prev.includes(payload.username)) return prev;
          return [...prev, payload.username];
        });
      })
      .on("broadcast", { event: "typing_stop" }, ({ payload }) => {
        setTypingUsers((prev) => prev.filter((u) => u !== payload.username));
      })
      .on("broadcast", { event: "member_kicked" }, ({ payload }) => {
        if (payload.userId === profile.id) {
          window.location.href = "/app?kicked=true";
        }
        setMembers((prev) => prev.filter((m) => m.user_id !== payload.userId));
      })
      .on("broadcast", { event: "member_muted" }, ({ payload }) => {
        setMutedUsers((prev) => {
          const next = new Set(prev);
          next.add(payload.userId);
          return next;
        });
      })
      .on("broadcast", { event: "member_unmuted" }, ({ payload }) => {
        setMutedUsers((prev) => {
          const next = new Set(prev);
          next.delete(payload.userId);
          return next;
        });
      })
      .on("broadcast", { event: "lofi_track_change" }, ({ payload }) => {
        setLofiTrackId(payload.trackId);
        setLofiPlaying(payload.action === "play");
      })
      .subscribe();

    channelRef.current = broadcastChannel;

    // DB changes: new messages
    const messagesChannel = supabase
      .channel(`room:${room.id}:messages`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "room_messages", filter: `room_id=eq.${room.id}` },
        async (payload) => {
          // Fetch with profile data
          const { data } = await supabase
            .from("room_messages")
            .select("id, content, created_at, user_id, profiles(id, username, avatar_url)")
            .eq("id", payload.new.id)
            .single();
          if (data) {
            setMessages((prev) => [...prev, data as any]);
            // Auto-dismiss typing for this user
            if (data.profiles) {
              const username = (data.profiles as any).username;
              setTypingUsers((prev) => prev.filter((u) => u !== username));
            }
          }
        }
      )
      .subscribe();

    // DB changes: session updates
    const sessionChannel = supabase
      .channel(`room:${room.id}:session`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "study_sessions", filter: `room_id=eq.${room.id}` },
        (payload) => {
          setSession(payload.new as StudySession);
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "study_sessions", filter: `room_id=eq.${room.id}` },
        (payload) => {
          setSession(payload.new as StudySession);
        }
      )
      .subscribe();

    return () => {
      presenceChannel.untrack();
      supabase.removeChannel(presenceChannel);
      supabase.removeChannel(broadcastChannel);
      supabase.removeChannel(messagesChannel);
      supabase.removeChannel(sessionChannel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.id, profile.id]);

  const broadcastTyping = useCallback(() => {
    if (!channelRef.current) return;
    channelRef.current.send({
      type: "broadcast",
      event: "typing_start",
      payload: { username: profile.username },
    });
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      channelRef.current?.send({
        type: "broadcast",
        event: "typing_stop",
        payload: { username: profile.username },
      });
    }, 2500);
  }, [profile.username]);

  const broadcastTimerUpdate = useCallback((updatedSession: StudySession) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "timer_update",
      payload: { session: updatedSession },
    });
    setSession(updatedSession);
  }, []);

  // Lofi track broadcast
  const broadcastLofiChange = useCallback((trackId: string, action: "play" | "pause" | "skip") => {
    channelRef.current?.send({
      type: "broadcast",
      event: "lofi_track_change",
      payload: { trackId, action },
    });
    setLofiTrackId(trackId);
    setLofiPlaying(action === "play");
  }, []);

  // Admin actions
  const handleAdminAction = async (action: "kick" | "mute" | "unmute", targetUserId: string) => {
    setAdminActionLoading(true);
    try {
      const res = await fetch("/api/room/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, roomId: room.id, targetUserId }),
      });
      const data = await res.json();
      if (!res.ok) {
        console.error("Admin action failed:", data.error);
        return;
      }
      // Broadcast the event to all members
      if (action === "kick") {
        channelRef.current?.send({
          type: "broadcast",
          event: "member_kicked",
          payload: { userId: targetUserId },
        });
        setMembers((prev) => prev.filter((m) => m.user_id !== targetUserId));
      } else if (action === "mute") {
        channelRef.current?.send({
          type: "broadcast",
          event: "member_muted",
          payload: { userId: targetUserId },
        });
        setMutedUsers((prev) => { const next = new Set(prev); next.add(targetUserId); return next; });
      } else if (action === "unmute") {
        channelRef.current?.send({
          type: "broadcast",
          event: "member_unmuted",
          payload: { userId: targetUserId },
        });
        setMutedUsers((prev) => { const next = new Set(prev); next.delete(targetUserId); return next; });
      }
    } catch (err) {
      console.error("Admin action error:", err);
    } finally {
      setAdminActionLoading(false);
      setAdminMenuOpen(null);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-background overflow-hidden">
      <RoomHeader room={room} userRole={userRole} memberCount={members.length} />

      {/* Announcement banner */}
      <AnimatePresence>
        {showAnnouncement && announcement && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="bg-accent/10 border-b border-accent/20 px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-accent text-xs font-semibold uppercase tracking-wide shrink-0">📢 Announcement</span>
                <span className="text-text-secondary text-sm truncate">{announcement.content}</span>
              </div>
              <button
                onClick={() => setShowAnnouncement(false)}
                className="text-text-muted hover:text-text-secondary transition-colors shrink-0 text-lg leading-none"
              >
                ×
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: Timer + Members */}
        <div className="flex flex-col w-[320px] shrink-0 overflow-y-auto" style={{ borderRight: "1px solid var(--color-border)" }}>
          <RoomTimer
            room={room}
            session={session}
            userRole={userRole}
            onSessionUpdate={broadcastTimerUpdate}
          />
          <div className="px-3 py-2">
            <LofiPlayer
              isAdmin={isOwnerOrMod}
              onTrackChange={broadcastLofiChange}
              syncedTrackId={lofiTrackId}
              syncedPlaying={lofiPlaying}
            />
          </div>
          <RoomPresence members={members} currentUserId={profile.id} />
        </div>

        {/* Right: Panels */}
        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Panel tabs */}
          <div className="flex bg-sidebar" style={{ borderBottom: "1px solid var(--color-border)" }}>
            {([
              "chat",
              "goals",
              "people",
              ...(room.mode === "voice" ? (["voice"] as Panel[]) : []),
            ] as Panel[]).map((panel) => (
              <button
                key={panel}
                onClick={() => setActivePanel(panel)}
                className={`px-5 py-3 text-sm font-medium transition-colors capitalize relative ${
                  activePanel === panel
                    ? "text-text-primary"
                    : panel === "voice"
                    ? "text-blue-400/70 hover:text-blue-400"
                    : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {panel === "chat" && typingUsers.length > 0 && (
                  <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-accent" />
                )}
                {panel}
                {activePanel === panel && (
                  <motion.div
                    layoutId="room-panel-indicator"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-accent"
                  />
                )}
              </button>
            ))}
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-hidden">
            <AnimatePresence mode="wait">
              {activePanel === "chat" && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <RoomChat
                    roomId={room.id}
                    profile={profile}
                    messages={messages}
                    typingUsers={typingUsers.filter((u) => u !== profile.username)}
                    onTyping={broadcastTyping}
                    isOwnerOrMod={isOwnerOrMod}
                    isMuted={mutedUsers.has(profile.id)}
                  />
                </motion.div>
              )}
              {activePanel === "goals" && (
                <motion.div
                  key="goals"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <RoomGoals userId={profile.id} initialGoal={activeGoal} />
                </motion.div>
              )}
              {activePanel === "voice" && room.mode === "voice" && (
                <motion.div
                  key="voice"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  <RoomVoice
                    roomId={room.id}
                    userId={profile.id}
                    username={profile.username}
                    avatarUrl={profile.avatar_url}
                  />
                </motion.div>
              )}
              {activePanel === "people" && (
                <motion.div
                  key="people"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full overflow-y-auto"
                >
                  <div className="p-4 space-y-1">
                    <p className="section-label mb-3">Online Now · {members.length}</p>
                    {members.map((member) => {
                      const isSelf = member.user_id === profile.id;
                      const isTargetOwner = member.user_id === room.owner_id;
                      const canManage = isOwnerOrMod && !isSelf && !isTargetOwner;
                      const isMemberMuted = mutedUsers.has(member.user_id);

                      return (
                        <div
                          key={member.user_id}
                          className="flex items-center gap-3 p-2 rounded-lg transition-colors relative"
                          style={{ cursor: "default" }}
                          onMouseEnter={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "var(--color-hover-bg)")}
                          onMouseLeave={(e) => ((e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent")}
                        >
                          <div className="relative shrink-0">
                            <img
                              src={member.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${member.username}`}
                              alt={member.username}
                              className="w-8 h-8 rounded-full"
                            />
                            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background"
                              style={{ backgroundColor:
                                member.status === "studying" ? "var(--color-online)" :
                                member.status === "break" ? "var(--color-break)" :
                                member.status === "in_voice" ? "var(--color-focus)" :
                                "var(--color-text-muted)"
                              }} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <p className="text-sm font-medium text-text-primary truncate">
                                {member.username}
                                {isSelf && (
                                  <span className="text-text-muted ml-1 text-xs">(you)</span>
                                )}
                              </p>
                              {isMemberMuted && (
                                <VolumeX size={12} style={{ color: "var(--color-text-muted)", flexShrink: 0 }} />
                              )}
                            </div>
                            {member.goal && (
                              <p className="text-xs text-text-muted truncate">{member.goal}</p>
                            )}
                          </div>
                          <span className="text-xs capitalize shrink-0"
                            style={{ color:
                              member.status === "studying" ? "var(--color-online)" :
                              member.status === "break" ? "var(--color-break)" :
                              member.status === "in_voice" ? "var(--color-focus)" :
                              "var(--color-text-muted)"
                            }}>
                            {isMemberMuted ? "muted" : member.status.replace("_", " ")}
                          </span>

                          {/* Admin menu trigger */}
                          {canManage && (
                            <div className="relative" ref={adminMenuOpen === member.user_id ? adminMenuRef : undefined}>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setAdminMenuOpen(adminMenuOpen === member.user_id ? null : member.user_id);
                                }}
                                className="p-1 rounded transition-colors"
                                style={{ color: "var(--color-text-muted)" }}
                                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-hover-bg-md)")}
                                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                              >
                                <MoreHorizontal size={16} />
                              </button>

                              {/* Dropdown */}
                              <AnimatePresence>
                                {adminMenuOpen === member.user_id && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                    transition={{ duration: 0.12 }}
                                    className="absolute right-0 top-full mt-1 z-50 py-1 min-w-[160px]"
                                    style={{
                                      background: "var(--color-elevated)",
                                      border: "1px solid var(--color-border)",
                                      borderRadius: "var(--radius-md)",
                                      boxShadow: "0 4px 16px rgba(0,0,0,0.12)",
                                    }}
                                  >
                                    <button
                                      onClick={() => handleAdminAction(isMemberMuted ? "unmute" : "mute", member.user_id)}
                                      disabled={adminActionLoading}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors disabled:opacity-50"
                                      style={{ color: "var(--color-text-primary)" }}
                                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-hover-bg)")}
                                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                                    >
                                      {isMemberMuted ? <Volume2 size={14} /> : <VolumeX size={14} />}
                                      {isMemberMuted ? "Unmute" : "Mute"}
                                    </button>
                                    <button
                                      onClick={() => handleAdminAction("kick", member.user_id)}
                                      disabled={adminActionLoading}
                                      className="w-full flex items-center gap-2 px-3 py-2 text-sm text-left transition-colors disabled:opacity-50"
                                      style={{ color: "var(--color-destructive)" }}
                                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "var(--color-hover-bg)")}
                                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                                    >
                                      <UserMinus size={14} />
                                      Kick from room
                                    </button>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {members.length === 0 && (
                      <p className="text-text-muted text-sm py-4 text-center">No one online yet</p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
}
