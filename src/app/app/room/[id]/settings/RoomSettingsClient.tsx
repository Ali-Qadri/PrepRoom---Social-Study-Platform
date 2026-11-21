"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { COVER_THEMES, ROOM_SUBJECTS } from "@/lib/utils";
import Link from "next/link";
import type { Room } from "@/lib/supabase/types";

type MemberWithProfile = {
  id: string;
  user_id: string;
  role: "owner" | "moderator" | "member";
  profiles: { id: string; username: string; avatar_url: string | null };
};

interface RoomSettingsClientProps {
  room: Room;
  currentUserId: string;
  currentUserRole: "owner" | "moderator";
  members: MemberWithProfile[];
}

export function RoomSettingsClient({
  room,
  currentUserId,
  currentUserRole,
  members,
}: RoomSettingsClientProps) {
  const router = useRouter();
  const supabase = createClient();
  const [tab, setTab] = useState<"general" | "members" | "danger">("general");

  // Form state
  const [name, setName] = useState(room.name);
  const [description, setDescription] = useState(room.description ?? "");
  const [subject, setSubject] = useState(room.subject);
  const [coverTheme, setCoverTheme] = useState(room.cover_theme ?? "aurora");
  const [visibility, setVisibility] = useState<"public" | "private">(room.visibility as any);
  const [capacity, setCapacity] = useState(room.capacity);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState("");

  // Announcement
  const [announcement, setAnnouncement] = useState("");
  const [postingAnn, setPostingAnn] = useState(false);

  // Danger
  const [closing, setClosing] = useState(false);
  const [confirmClose, setConfirmClose] = useState("");

  const isOwner = currentUserRole === "owner";

  const saveGeneral = async () => {
    setSaving(true);
    setSaveMsg("");
    try {
      const { error } = await supabase
        .from("rooms")
        .update({ name, description, subject, cover_theme: coverTheme, visibility, capacity })
        .eq("id", room.id);
      if (error) throw error;
      setSaveMsg("Saved!");
      setTimeout(() => setSaveMsg(""), 2000);
    } catch {
      setSaveMsg("Error saving changes");
    } finally {
      setSaving(false);
    }
  };

  const postAnnouncement = async () => {
    if (!announcement.trim()) return;
    setPostingAnn(true);
    try {
      await supabase.from("room_announcements").insert({
        room_id: room.id,
        content: announcement.trim(),
        created_by: currentUserId,
      });
      setAnnouncement("");
    } finally {
      setPostingAnn(false);
    }
  };

  const changeMemberRole = async (userId: string, newRole: "moderator" | "member") => {
    await supabase
      .from("room_members")
      .update({ role: newRole })
      .eq("room_id", room.id)
      .eq("user_id", userId);
    router.refresh();
  };

  const removeMember = async (userId: string) => {
    await supabase
      .from("room_members")
      .delete()
      .eq("room_id", room.id)
      .eq("user_id", userId);
    router.refresh();
  };

  const closeRoom = async () => {
    if (confirmClose !== room.name) return;
    setClosing(true);
    await supabase.from("rooms").update({ status: "closed" }).eq("id", room.id);
    router.push("/app/my-rooms");
  };

  const tabs = [
    { key: "general", label: "General" },
    { key: "members", label: `Members (${members.length})` },
    ...(isOwner ? [{ key: "danger", label: "Danger Zone" }] : []),
  ] as const;

  return (
    <div className="max-w-2xl mx-auto px-6 py-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <Link
          href={`/app/room/${room.id}`}
          className="text-text-muted hover:text-text-primary transition-colors p-1 -ml-1"
        >
          ←
        </Link>
        <div>
          <h1 className="text-xl font-bold text-text-primary">Room Settings</h1>
          <p className="text-text-muted text-sm">{room.name}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 p-1 bg-card rounded-xl mb-6 border border-white/5">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key as any)}
            className={`flex-1 py-2 text-sm font-medium rounded-lg transition-colors ${
              tab === t.key
                ? "bg-elevated text-text-primary shadow-sm"
                : "text-text-muted hover:text-text-secondary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* General */}
      {tab === "general" && (
        <div className="space-y-5">
          <div>
            <label className="label">Room name</label>
            <input
              className="input-base"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea
              className="input-base resize-none"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Subject</label>
              <select
                className="input-base"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              >
                {ROOM_SUBJECTS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Visibility</label>
              <select
                className="input-base"
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as any)}
              >
                <option value="public">Public</option>
                <option value="private">Private</option>
              </select>
            </div>
          </div>

          {/* Cover theme */}
          <div>
            <label className="label">Cover theme</label>
            <div className="grid grid-cols-6 gap-2 mt-2">
              {COVER_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setCoverTheme(theme.id)}
                  className={`h-10 rounded-lg bg-gradient-to-br ${theme.class} border-2 transition-all ${
                    coverTheme === theme.id ? "border-accent scale-105" : "border-transparent hover:scale-105"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Capacity */}
          <div>
            <label className="label">Capacity: {capacity}</label>
            <input
              type="range"
              min={2}
              max={30}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
              className="w-full accent-accent mt-2"
            />
            <div className="flex justify-between text-xs text-text-muted mt-1">
              <span>2</span><span>30</span>
            </div>
          </div>

          {/* Announcement */}
          <div className="pt-2 border-t border-white/5">
            <label className="label">Post announcement</label>
            <div className="flex gap-2 mt-2">
              <input
                className="input-base flex-1"
                value={announcement}
                onChange={(e) => setAnnouncement(e.target.value)}
                placeholder="Announce something to the room…"
                maxLength={300}
              />
              <button
                onClick={postAnnouncement}
                disabled={!announcement.trim() || postingAnn}
                className="btn-primary text-sm px-4 disabled:opacity-50"
              >
                Post
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              onClick={saveGeneral}
              disabled={saving}
              className="btn-primary disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save changes"}
            </button>
            {saveMsg && (
              <span className={`text-sm ${saveMsg.startsWith("Error") ? "text-red-400" : "text-green-400"}`}>
                {saveMsg}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Members */}
      {tab === "members" && (
        <div className="space-y-2">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex items-center gap-3 p-3 card"
            >
              <img
                src={m.profiles.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${m.profiles.username}`}
                alt={m.profiles.username}
                className="w-9 h-9 rounded-full shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-text-primary truncate">
                  {m.profiles.username}
                  {m.user_id === currentUserId && <span className="text-text-muted ml-1 text-xs">(you)</span>}
                </p>
                <p className="text-xs text-text-muted capitalize">{m.role}</p>
              </div>
              {isOwner && m.user_id !== currentUserId && m.role !== "owner" && (
                <div className="flex gap-1.5">
                  {m.role === "member" && (
                    <button
                      onClick={() => changeMemberRole(m.user_id, "moderator")}
                      className="text-xs px-2.5 py-1 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-colors"
                    >
                      Make mod
                    </button>
                  )}
                  {m.role === "moderator" && (
                    <button
                      onClick={() => changeMemberRole(m.user_id, "member")}
                      className="text-xs px-2.5 py-1 rounded-lg bg-card text-text-muted hover:bg-elevated transition-colors"
                    >
                      Remove mod
                    </button>
                  )}
                  <button
                    onClick={() => removeMember(m.user_id)}
                    className="text-xs px-2.5 py-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Danger */}
      {tab === "danger" && isOwner && (
        <div className="space-y-6">
          <div className="border border-red-500/20 rounded-xl p-5 bg-red-500/5">
            <h3 className="text-base font-semibold text-red-400 mb-2">Close Room</h3>
            <p className="text-sm text-text-muted mb-4">
              Permanently close this room. All members will be removed and the room will no longer be accessible. This cannot be undone.
            </p>
            <label className="label text-red-400/80">
              Type <span className="font-mono text-red-400">{room.name}</span> to confirm
            </label>
            <input
              className="input-base mt-2 border-red-500/30 focus:border-red-500/60"
              value={confirmClose}
              onChange={(e) => setConfirmClose(e.target.value)}
              placeholder={room.name}
            />
            <button
              onClick={closeRoom}
              disabled={confirmClose !== room.name || closing}
              className="mt-3 w-full py-2.5 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-sm transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {closing ? "Closing…" : "Close Room Permanently"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
