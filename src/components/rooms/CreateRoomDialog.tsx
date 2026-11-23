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
import { Segmented } from "@/components/ui/segmented";
import { Check } from "lucide-react";
import { ROOM_SUBJECTS, COVER_THEMES } from "@/lib/utils";

type Props = {
  open: boolean;
  onClose: () => void;
  userId: string;
};

export function CreateRoomDialog({ open, onClose, userId }: Props) {
  const router = useRouter();
  const supabase = createClient();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [subject, setSubject] = useState<string>(ROOM_SUBJECTS[0]);
  const [customSubject, setCustomSubject] = useState("");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [mode, setMode] = useState<"silent" | "discussion" | "voice">("silent");
  const [capacity, setCapacity] = useState(10);
  const [focusMinutes, setFocusMinutes] = useState(25);
  const [coverTheme, setCoverTheme] = useState<string>(COVER_THEMES[0].id);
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

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create a room</DialogTitle>
          <DialogDescription>Set up a study room for yourself and others.</DialogDescription>
        </DialogHeader>

        <div className="p-6 pt-5 space-y-5">
          {/* Name */}
          <div className="space-y-1.5">
            <Label htmlFor="room-name">Room name</Label>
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
              className="min-h-[72px] resize-none"
            />
          </div>

          {/* Subject */}
          <div className="space-y-2">
            <Label htmlFor="room-subject">Subject</Label>
            <select
              id="room-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="input-base"
            >
              {ROOM_SUBJECTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
              <option value="Other">Other (custom)</option>
            </select>
            {subject === "Other" && (
              <Input
                placeholder="Enter subject"
                value={customSubject}
                onChange={(e) => setCustomSubject(e.target.value)}
                maxLength={40}
                aria-label="Custom subject"
              />
            )}
          </div>

          {/* Cover colour */}
          <div className="space-y-2">
            <Label id="cover-label">Colour</Label>
            <div className="flex gap-2.5 flex-wrap" role="radiogroup" aria-labelledby="cover-label">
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

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Visibility</Label>
              <Segmented
                label="Visibility"
                value={visibility}
                onChange={setVisibility}
                options={[{ value: "public", label: "Public" }, { value: "private", label: "Private" }]}
              />
            </div>
            <div className="space-y-2">
              <Label>Mode</Label>
              <Segmented
                label="Mode"
                value={mode}
                onChange={setMode}
                options={[{ value: "silent", label: "Silent" }, { value: "discussion", label: "Chat" }, { value: "voice", label: "Voice" }]}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="capacity">Capacity</Label>
              <span className="text-[13px] num font-medium">{capacity} people</span>
            </div>
            <input
              id="capacity"
              type="range"
              min={2}
              max={30}
              value={capacity}
              onChange={(e) => setCapacity(parseInt(e.target.value))}
              className="w-full"
              style={{ accentColor: "var(--color-ink)" }}
            />
          </div>

          <div className="space-y-2">
            <Label>Default focus length</Label>
            <Segmented
              label="Default focus length"
              value={focusMinutes}
              onChange={setFocusMinutes}
              options={[25, 50, 90].map((m) => ({ value: m, label: `${m} min` }))}
            />
          </div>

          {error && (
            <p
              role="alert"
              className="text-[13px] px-4 py-3 rounded-xl"
              style={{ color: "var(--color-error)", backgroundColor: "var(--color-destructive-muted)" }}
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
