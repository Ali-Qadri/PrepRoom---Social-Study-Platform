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
import { MoreHorizontal, VolumeX, Volume2, UserMinus, Megaphone, X } from "lucide-react";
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

  const PANEL_LABEL: Record<Panel, string> = { chat: "Chat", goals: "Goals", people: "People", voice: "Voice" };
  const panels = [
    "chat",
    "goals",
    "people",
    ...(room.mode === "voice" ? (["voice"] as Panel[]) : []),
  ] as Panel[];

  return (
    <div className="flex flex-col h-[100dvh] overflow-hidden" style={{ backgroundColor: "var(--color-background)" }}>
      <RoomHeader room={room} userRole={userRole} memberCount={members.length} />

      {/* Announcement banner */}
      <AnimatePresence>
        {showAnnouncement && announcement && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="px-4 md:px-6 pb-3"
          >
            <div
              className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
              style={{ backgroundColor: "var(--tile-butter)" }}
              role="status"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Megaphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="text-sm truncate">{announcement.content}</span>
              </div>
              <button
                onClick={() => setShowAnnouncement(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 hover-bg-row"
                aria-label="Dismiss announcement"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main layout */}
      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden px-4 md:px-6 pb-4 md:pb-6">
        <div className="grid gap-4 md:gap-5 lg:h-full lg:grid-cols-[minmax(0,1fr)_400px]">
          {/* Timer, music, people */}
          <div className="min-w-0 flex flex-col gap-4 md:gap-5 lg:overflow-y-auto lg:pr-1">
            <div className="rise">
              <RoomTimer
                room={room}
                session={session}
                userRole={userRole}
                onSessionUpdate={broadcastTimerUpdate}
              />
            </div>
            <div className="grid gap-4 md:gap-5 md:grid-cols-2 items-start">
              <div className="rise rise-2">
                <LofiPlayer
                  isAdmin={isOwnerOrMod}
                  onTrackChange={broadcastLofiChange}
                  syncedTrackId={lofiTrackId}
                  syncedPlaying={lofiPlaying}
                />
              </div>
              <div className="rise rise-3">
                <RoomPresence members={members} currentUserId={profile.id} />
              </div>
            </div>
          </div>

          {/* Panels */}
          <section
            className="card rise rise-2 flex flex-col overflow-hidden min-h-[520px] lg:min-h-0"
            style={{ borderRadius: "var(--radius-xl)" }}
            aria-label="Room panels"
          >
            <div className="p-2" style={{ borderBottom: "1px solid var(--color-border)" }}>
              <div role="tablist" aria-label="Panels" className="flex items-center gap-1 p-1 rounded-full" style={{ backgroundColor: "var(--color-sunken)" }}>
                {panels.map((panel) => {
                  const active = activePanel === panel;
                  return (
                    <button
                      key={panel}
                      role="tab"
                      aria-selected={active}
                      onClick={() => setActivePanel(panel)}
                      className="relative flex-1 h-9 rounded-full text-[13px] font-medium"
                      style={{ color: active ? "var(--color-text-primary)" : "var(--color-text-secondary)" }}
                    >
                      {active && (
                        <motion.span
                          layoutId="room-panel-pill"
                          className="absolute inset-0 rounded-full"
                          style={{ backgroundColor: "var(--color-surface)", boxShadow: "var(--shadow-card)" }}
                          transition={{ type: "spring", stiffness: 500, damping: 40 }}
                        />
                      )}
                      <span className="relative inline-flex items-center gap-1.5">
                        {PANEL_LABEL[panel]}
                        {panel === "chat" && typingUsers.length > 0 && !active && (
                          <span className="sr-only">(someone is typing)</span>
                        )}
                        {panel === "people" && <span className="num opacity-60">{members.length}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Panel content */}
            <div className="flex-1 min-h-0 overflow-hidden">
              <AnimatePresence mode="wait">
                {activePanel === "chat" && (
                  <motion.div key="chat" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="h-full">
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
                  <motion.div key="goals" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="h-full">
                    <RoomGoals userId={profile.id} initialGoal={activeGoal} />
                  </motion.div>
                )}
                {activePanel === "voice" && room.mode === "voice" && (
                  <motion.div key="voice" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="h-full">
                    <RoomVoice roomId={room.id} userId={profile.id} username={profile.username} avatarUrl={profile.avatar_url} />
                  </motion.div>
                )}
                {activePanel === "people" && (
                  <motion.div key="people" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="h-full overflow-y-auto">
                    <ul className="p-2">
                      {members.map((member) => {
                        const isSelf = member.user_id === profile.id;
                        const isTargetOwner = member.user_id === room.owner_id;
                        const canManage = isOwnerOrMod && !isSelf && !isTargetOwner;
                        const isMemberMuted = mutedUsers.has(member.user_id);
                        const statusTile =
                          member.status === "studying" ? "var(--tile-mint)" :
                          member.status === "break" ? "var(--tile-butter)" :
                          (member.status as string) === "in_voice" ? "var(--tile-lavender)" :
                          "var(--tile-stone)";

                        return (
                          <li key={member.user_id} className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover-bg-row relative">
                            <img
                              src={member.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(member.username)}`}
                              alt=""
                              className="w-10 h-10 rounded-full shrink-0"
                              style={{ backgroundColor: "var(--tile-stone)" }}
                            />
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-medium truncate flex items-center gap-1.5">
                                {member.username}
                                {isSelf && <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>(you)</span>}
                                {isMemberMuted && <VolumeX size={12} style={{ color: "var(--color-text-muted)" }} aria-label="Muted" />}
                              </p>
                              {member.goal && (
                                <p className="text-[13px] truncate" style={{ color: "var(--color-text-muted)" }}>{member.goal}</p>
                              )}
                            </div>
                            <span className="tag capitalize shrink-0" style={{ backgroundColor: statusTile, color: "var(--color-text-primary)" }}>
                              {isMemberMuted ? "muted" : member.status.replace("_", " ")}
                            </span>

                            {canManage && (
                              <div className="relative" ref={adminMenuOpen === member.user_id ? adminMenuRef : undefined}>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setAdminMenuOpen(adminMenuOpen === member.user_id ? null : member.user_id);
                                  }}
                                  className="w-8 h-8 rounded-full flex items-center justify-center hover-bg-row"
                                  style={{ color: "var(--color-text-muted)" }}
                                  aria-label={`Manage ${member.username}`}
                                  aria-haspopup="menu"
                                  aria-expanded={adminMenuOpen === member.user_id}
                                >
                                  <MoreHorizontal size={16} />
                                </button>

                                <AnimatePresence>
                                  {adminMenuOpen === member.user_id && (
                                    <motion.div
                                      role="menu"
                                      initial={{ opacity: 0, scale: 0.96, y: -4 }}
                                      animate={{ opacity: 1, scale: 1, y: 0 }}
                                      exit={{ opacity: 0, scale: 0.96, y: -4 }}
                                      transition={{ duration: 0.12 }}
                                      className="absolute right-0 top-full mt-1 z-50 p-1.5 min-w-[180px] rounded-[16px] origin-top-right"
                                      style={{ background: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-float)" }}
                                    >
                                      <button
                                        role="menuitem"
                                        onClick={() => handleAdminAction(isMemberMuted ? "unmute" : "mute", member.user_id)}
                                        disabled={adminActionLoading}
                                        className="w-full flex items-center gap-2 h-9 px-3 rounded-xl text-sm text-left hover-bg-row disabled:opacity-50"
                                      >
                                        {isMemberMuted ? <Volume2 size={14} /> : <VolumeX size={14} />}
                                        {isMemberMuted ? "Unmute" : "Mute"}
                                      </button>
                                      <button
                                        role="menuitem"
                                        onClick={() => handleAdminAction("kick", member.user_id)}
                                        disabled={adminActionLoading}
                                        className="w-full flex items-center gap-2 h-9 px-3 rounded-xl text-sm text-left hover-bg-row disabled:opacity-50"
                                        style={{ color: "var(--color-destructive)" }}
                                      >
                                        <UserMinus size={14} />
                                        Remove from room
                                      </button>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            )}
                          </li>
                        );
                      })}
                      {members.length === 0 && (
                        <li className="text-sm py-10 text-center" style={{ color: "var(--color-text-muted)" }}>No one else is here yet</li>
                      )}
                    </ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
