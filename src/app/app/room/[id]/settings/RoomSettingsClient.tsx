"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { COVER_THEMES, ROOM_SUBJECTS, coverTile } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, Megaphone } from "lucide-react";
import { Page } from "@/components/layout/Page";
import { Segmented } from "@/components/ui/segmented";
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
  const [coverTheme, setCoverTheme] = useState<string>(room.cover_theme ?? "slate");
  const [visibility, setVisibility] = useState<"public" | "private">(room.visibility as "public" | "private");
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
      setSaveMsg("Saved");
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
    { value: "general", label: "General" },
    { value: "members", label: `Members ${members.length}` },
    ...(isOwner ? [{ value: "danger", label: "Close room" }] : []),
  ] as Array<{ value: "general" | "members" | "danger"; label: string }>;

  return (
    <Page className="max-w-[820px]">
      <div className="rise flex items-center gap-3 mb-8">
        <Link href={`/app/room/${room.id}`} className="icon-btn" aria-label="Back to room">
          <ArrowLeft className="w-[18px] h-[18px]" />
        </Link>
        <span
          className="w-11 h-11 rounded-[14px] flex items-center justify-center font-semibold shrink-0"
          style={{ backgroundColor: coverTile(coverTheme) }}
          aria-hidden="true"
        >
          {name.charAt(0).toUpperCase() || "R"}
        </span>
        <div className="min-w-0">
          <h1 style={{ fontSize: 24 }}>Room settings</h1>
          <p className="text-sm truncate" style={{ color: "var(--color-text-muted)" }}>{room.name}</p>
        </div>
      </div>

      <Segmented label="Settings section" value={tab} onChange={setTab} options={tabs} className="mb-6 max-w-[460px]" />

      <AnimatePresence mode="wait">
        <motion.div
          key={tab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="flex flex-col gap-5"
        >
          {tab === "general" && (
            <>
              <section className="card p-6 grid gap-5" aria-labelledby="rs-details">
                <h2 id="rs-details">Details</h2>
                <div>
                  <label htmlFor="rs-name" className="label">Room name</label>
                  <input id="rs-name" className="input-base" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
                </div>
                <div>
                  <label htmlFor="rs-desc" className="label">Description</label>
                  <textarea id="rs-desc" className="input-base resize-none" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={200} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="rs-subject" className="label">Subject</label>
                    <select id="rs-subject" className="input-base" value={subject} onChange={(e) => setSubject(e.target.value)}>
                      {!(ROOM_SUBJECTS as readonly string[]).includes(subject) && <option value={subject}>{subject}</option>}
                      {ROOM_SUBJECTS.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <span className="label">Visibility</span>
                    <Segmented
                      label="Visibility"
                      value={visibility}
                      onChange={setVisibility}
                      options={[{ value: "public", label: "Public" }, { value: "private", label: "Private" }]}
                    />
                  </div>
                </div>
                <div>
                  <span className="label" id="rs-colour">Colour</span>
                  <div className="flex gap-2.5 flex-wrap" role="radiogroup" aria-labelledby="rs-colour">
                    {COVER_THEMES.map((theme) => {
                      const active = coverTheme === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={theme.label}
                          onClick={() => setCoverTheme(theme.id)}
                          className="w-10 h-10 rounded-full flex items-center justify-center"
                          style={{
                            backgroundColor: theme.tile,
                            boxShadow: active ? "0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-ink)" : "inset 0 0 0 1px var(--color-border)",
                            transition: "box-shadow var(--dur-micro)",
                          }}
                        >
                          {active && <Check className="w-4 h-4" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="rs-cap" className="label">Capacity</label>
                    <span className="text-[13px] num font-medium">{capacity} people</span>
                  </div>
                  <input id="rs-cap" type="range" min={2} max={30} value={capacity} onChange={(e) => setCapacity(Number(e.target.value))} className="w-full" style={{ accentColor: "var(--color-ink)" }} />
                </div>
                <div className="flex items-center gap-3">
                  <button onClick={saveGeneral} disabled={saving} className="btn-primary">{saving ? "Saving" : "Save changes"}</button>
                  {saveMsg && (
                    <span role="status" className="text-[13px]" style={{ color: saveMsg.startsWith("Error") ? "var(--color-error)" : "var(--color-success)" }}>{saveMsg}</span>
                  )}
                </div>
              </section>

              <section className="card p-6" aria-labelledby="rs-ann">
                <h2 id="rs-ann">Announcement</h2>
                <p className="mt-1 mb-4 text-sm" style={{ color: "var(--color-text-secondary)" }}>Shown as a banner to everyone in the room.</p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="rs-ann-input" className="sr-only">Announcement</label>
                  <input
                    id="rs-ann-input"
                    className="input-base flex-1"
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    placeholder="Exam review starts at 7pm"
                    maxLength={300}
                  />
                  <button onClick={postAnnouncement} disabled={!announcement.trim() || postingAnn} className="btn-primary">
                    <Megaphone className="w-4 h-4" /> Post
                  </button>
                </div>
              </section>
            </>
          )}

          {tab === "members" && (
            <ul className="card p-2">
              {members.map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2.5 rounded-2xl hover-bg-row">
                  <img
                    src={m.profiles.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(m.profiles.username)}`}
                    alt=""
                    className="w-10 h-10 rounded-full shrink-0"
                    style={{ backgroundColor: "var(--tile-stone)" }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {m.profiles.username}
                      {m.user_id === currentUserId && <span className="ml-1 text-xs" style={{ color: "var(--color-text-muted)" }}>(you)</span>}
                    </p>
                    <p className="text-[13px] capitalize" style={{ color: "var(--color-text-muted)" }}>{m.role}</p>
                  </div>
                  {isOwner && m.user_id !== currentUserId && m.role !== "owner" && (
                    <div className="flex gap-1.5">
                      {m.role === "member" && (
                        <button onClick={() => changeMemberRole(m.user_id, "moderator")} className="btn-secondary" style={{ minHeight: 34, fontSize: 13 }}>
                          Make moderator
                        </button>
                      )}
                      {m.role === "moderator" && (
                        <button onClick={() => changeMemberRole(m.user_id, "member")} className="btn-secondary" style={{ minHeight: 34, fontSize: 13 }}>
                          Remove moderator
                        </button>
                      )}
                      <button onClick={() => removeMember(m.user_id)} className="btn-ghost" style={{ minHeight: 34, fontSize: 13, color: "var(--color-destructive)" }}>
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}

          {tab === "danger" && isOwner && (
            <section className="card p-6" style={{ borderColor: "var(--color-destructive-muted)" }} aria-labelledby="rs-close">
              <h2 id="rs-close" style={{ color: "var(--color-destructive)" }}>Close this room</h2>
              <p className="mt-1 mb-5 text-sm max-w-[60ch]" style={{ color: "var(--color-text-secondary)" }}>
                Everyone is removed and the room can&apos;t be opened again. This can&apos;t be undone.
              </p>
              <label htmlFor="rs-confirm" className="label">Type the room name to confirm: {room.name}</label>
              <input
                id="rs-confirm"
                className="input-base max-w-[360px]"
                value={confirmClose}
                onChange={(e) => setConfirmClose(e.target.value)}
                placeholder={room.name}
                autoComplete="off"
              />
              <div className="mt-5">
                <button
                  onClick={closeRoom}
                  disabled={confirmClose !== room.name || closing}
                  className="btn-primary"
                  style={{ backgroundColor: "var(--color-destructive)", borderColor: "var(--color-destructive)", color: "var(--color-on-accent)" }}
                >
                  {closing ? "Closing" : "Close room"}
                </button>
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>
    </Page>
  );
}
