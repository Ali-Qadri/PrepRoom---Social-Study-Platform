"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ROOM_SUBJECTS, COVER_THEMES } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  userId: string;
};

// Solid cover colors for theme swatches — no gradients
const SWATCH_COLORS: Record<string, string> = {
  purple: "#7C3AED",
  blue:   "#2563EB",
  green:  "#059669",
  amber:  "#D97706",
  rose:   "#E11D48",
  slate:  "#475569",
};

export function CreateRoomDialog({ open, onClose, userId }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState(ROOM_SUBJECTS[0]);
  const [customSubject, setCustomSubject] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [mode, setMode] = useState<"silent" | "discussion" | "voice">("silent");
  const [capacity, setCapacity] = useState(10);
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [coverTheme, setCoverTheme] = useState(COVER_THEMES[0].id);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleCreate() {
    if (!name.trim()) {
      setError("Room name is required.");
      return;
    }
    setLoading(true);
    setError("");

    const finalSubject = subject === "Other" && customSubject.trim()
      ? customSubject.trim()
      : subject;

    const { data: room, error: err } = await supabase
      .from("rooms")
      .insert({
        owner_id: userId,
        name: name.trim(),
        description: description.trim() || null,
        subject: finalSubject,
        visibility,
        mode,
        capacity,
        focus_duration: focusMinutes,
        cover_theme: coverTheme,
        status: "active",
      })
      .select()
      .single();

    if (err || !room) {
      setError(err?.message ?? "Failed to create room.");
      setLoading(false);
      return;
    }

    await supabase.from("room_members").insert({
      room_id: room.id,
      user_id: userId,
      role: "owner",
    });

    onClose();
    router.push(`/app/room/${room.id}`);
  }

  function handleClose() {
    if (!loading) {
      onClose();
      setName(""); setDescription(""); setError("");
      setSubject(ROOM_SUBJECTS[0]); setCustomSubject("");
      setVisibility("public"); setMode("silent");
      setCapacity(10); setFocusMinutes(25);
      setCoverTheme(COVER_THEMES[0].id);
    }
  }

  /* Shared inline style helpers — using design tokens */
  const pillActive: React.CSSProperties = {
    backgroundColor: "var(--color-accent-muted)",
    border: "1px solid var(--color-accent)",
    color: "var(--color-accent)",
    borderRadius: "var(--radius-sm)",
  };
  const pillInactive: React.CSSProperties = {
    backgroundColor: "var(--color-elevated)",
    border: "1px solid var(--color-border)",
    color: "var(--color-text-secondary)",
    borderRadius: "var(--radius-sm)",
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a room</DialogTitle>
          <DialogDescription>Set up a study room for yourself and others.</DialogDescription>
        </DialogHeader>

        <div className="p-6 pt-4 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="room-name">Room name *</Label>
            <Input
              id="room-name"
              placeholder="e.g. CS Finals Study Group"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
            />
          </div>

          {/* Description */}
          <div className="space-y-1.5">
            <Label htmlFor="room-desc">
              Description <span style={{ color: "var(--color-text-muted)" }}>(optional)</span>
            </Label>
            <Textarea
              id="room-desc"
              placeholder="What are you studying?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={200}
              className="min-h-[60px]"
            />
          </div>

          {/* Subject */}
          <div className="space-y-1.5">
            <Label>Subject</Label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm focus:outline-none"
              style={{
                borderRadius: "var(--radius-sm)",
                backgroundColor: "var(--color-elevated)",
                border: "1px solid var(--color-border)",
                color: "var(--color-text-primary)",
              }}
            >
              {ROOM_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              <option value="Other">Other (custom)</option>
            </select>
            {subject === "Other" && (
              <Input
                placeholder="Enter subject…"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                maxLength={40}
              />
            )}
          </div>

          {/* Cover theme */}
          <div className="space-y-1.5">
            <Label>Cover theme</Label>
            <div className="flex gap-2 flex-wrap">
              {COVER_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  onClick={() => setCoverTheme(theme.id)}
                  className="w-8 h-8 transition-all"
                  style={{
                    borderRadius: "var(--radius-sm)",
                    backgroundColor: SWATCH_COLORS[theme.id] ?? "#475569",
                    border: `2px solid ${coverTheme === theme.id ? "var(--color-accent)" : "transparent"}`,
                    transform: coverTheme === theme.id ? "scale(1.1)" : "scale(1)",
                  }}
                  title={theme.label}
                />
              ))}
            </div>
          </div>

          {/* Two-col: visibility + mode */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Visibility</Label>
              <div className="flex gap-2">
                {(["public", "private"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setVisibility(v)}
                    className="flex-1 py-1.5 text-xs font-medium transition-colors capitalize"
                    style={visibility === v ? pillActive : pillInactive}
                  >
                    {v}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Mode</Label>
              <div className="flex gap-1">
                {(["silent", "discussion", "voice"] as const).map((m) => (
                  <button
                    key={m}
                    onClick={() => setMode(m)}
                    className="flex-1 py-1.5 text-xs font-medium transition-colors capitalize"
                    style={mode === m ? pillActive : pillInactive}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Capacity */}
          <div className="space-y-1.5">
            <Label htmlFor="capacity">Capacity: {capacity}</Label>
            <input
              id="capacity"
              type="range"
              min={2}
              max={30}
              value={capacity}
              onChange={(e) => setCapacity(parseInt(e.target.value))}
              className="w-full"
              style={{ accentColor: "var(--color-accent)" }}
            />
            <div
              className="flex justify-between text-xs"
              style={{ color: "var(--color-text-muted)" }}
            >
              <span>2</span><span>30</span>
            </div>
          </div>

          {/* Focus duration */}
          <div className="space-y-1.5">
            <Label>Default focus duration</Label>
            <div className="grid grid-cols-3 gap-2">
              {[25, 50, 90].map((m) => (
                <button
                  key={m}
                  onClick={() => setFocusMinutes(m)}
                  className="py-1.5 text-xs font-medium transition-colors"
                  style={focusMinutes === m ? pillActive : pillInactive}
                >
                  {m} min
                </button>
              ))}
            </div>
          </div>

          {error && (
            <p
              className="text-xs px-3 py-2"
              style={{
                borderRadius: "var(--radius-sm)",
                color: "var(--color-destructive)",
                backgroundColor: "var(--color-destructive-muted)",
                border: "1px solid var(--color-destructive)",
                borderColor: "rgba(196,113,113,0.2)",
              }}
            >
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="ghost" onClick={handleClose} disabled={loading}>Cancel</Button>
          <Button onClick={handleCreate} loading={loading}>Create room</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
