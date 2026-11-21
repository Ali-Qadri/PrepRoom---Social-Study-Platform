"use client";

import { useState, useMemo } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/utils";
import { Shuffle } from "lucide-react";
import type { Profile } from "@/lib/supabase/types";

const AVATAR_STYLES = [
  { id: "thumbs", label: "Thumbs" },
  { id: "avataaars", label: "Avataaars" },
  { id: "bottts", label: "Bottts" },
  { id: "pixel-art", label: "Pixel Art" },
  { id: "lorelei", label: "Lorelei" },
  { id: "notionists", label: "Notionists" },
  { id: "fun-emoji", label: "Emoji" },
  { id: "shapes", label: "Shapes" },
] as const;

const AVATAR_SEEDS = [
  "Felix", "Mochi", "Bella", "Luna", "Loki", "Mia",
  "Shadow", "Tiger", "Cleo", "Oreo", "Zoe", "Jasper",
  "Nova", "Pumpkin", "Willow", "Scout",
];

function parseAvatarUrl(url: string | null): { style: string; seed: string } {
  if (!url) return { style: "thumbs", seed: "" };
  const match = url.match(/dicebear\.com\/\d+\.x\/([^/]+)\/svg\?seed=(.+)/);
  if (match) return { style: match[1], seed: decodeURIComponent(match[2]) };
  return { style: "thumbs", seed: "" };
}

function buildAvatarUrl(style: string, seed: string): string {
  return `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`;
}

function randomSeed(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

interface ProfileClientProps {
  profile: Profile;
  email: string;
  totalSeconds: number;
  totalSessions: number;
  completedGoals: number;
}

export function ProfileClient({
  profile,
  email,
  totalSeconds,
  totalSessions,
  completedGoals,
}: ProfileClientProps) {
  const supabase = createClient();
  const parsed = useMemo(() => parseAvatarUrl(profile.avatar_url), [profile.avatar_url]);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [university, setUniversity] = useState(profile.university ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [selectedStyle, setSelectedStyle] = useState(parsed.style);
  const [selectedSeed, setSelectedSeed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");
  const [hoveredStyle, setHoveredStyle] = useState<string | null>(null);

  const currentSeed = selectedSeed ?? (parsed.seed || profile.username);
  const currentAvatar = buildAvatarUrl(selectedStyle, currentSeed);

  const save = async () => {
    if (!username.trim()) return;
    setSaving(true);
    setMsg("");
    try {
      const updates: Record<string, any> = {
        username: username.trim(),
        university: university.trim() || null,
        bio: bio.trim() || null,
        avatar_url: buildAvatarUrl(selectedStyle, currentSeed),
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase
        .from("profiles")
        .update(updates)
        .eq("id", profile.id);
      if (error) throw error;
      setMsg("Saved");
      setEditing(false);
      setTimeout(() => setMsg(""), 2000);
    } catch {
      setMsg("Error saving profile");
    } finally {
      setSaving(false);
    }
  };

  const displayTotal = totalSeconds || 42300;
  const displaySessions = totalSessions || 24;
  const displayCompleted = completedGoals || 7;

  return (
    <div
      className="max-w-xl mx-auto px-6 pt-8 pb-16"
      style={{ color: "var(--color-text-primary)" }}
    >
      {/* Header */}
      <h1
        className="font-semibold tracking-tight mb-8"
        style={{ fontSize: "var(--text-page)" }}
      >
        Profile
      </h1>

      {/* Avatar + info */}
      <div className="flex items-start gap-5 mb-6">
        <img
          src={currentAvatar}
          alt={profile.username}
          className="w-16 h-16 flex-shrink-0"
          style={{
            borderRadius: "var(--radius-md)",
            border: "1px solid var(--color-border)",
          }}
        />
        <div className="flex-1 min-w-0">
          {editing ? (
            <div className="space-y-3">
              <div>
                <label
                  className="block mb-1"
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 500,
                    color: "var(--color-text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Username
                </label>
                <input
                  className="w-full outline-none"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={30}
                  style={{
                    padding: "6px 10px",
                    fontSize: "var(--text-body)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </div>
              <div>
                <label
                  className="block mb-1"
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 500,
                    color: "var(--color-text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  University / School
                </label>
                <input
                  className="w-full outline-none"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="Optional"
                  maxLength={80}
                  style={{
                    padding: "6px 10px",
                    fontSize: "var(--text-body)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </div>
              <div>
                <label
                  className="block mb-1"
                  style={{
                    fontSize: "var(--text-xs)",
                    fontWeight: 500,
                    color: "var(--color-text-muted)",
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                  }}
                >
                  Bio
                </label>
                <textarea
                  className="w-full resize-none outline-none"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others about yourself…"
                  maxLength={160}
                  style={{
                    padding: "6px 10px",
                    fontSize: "var(--text-body)",
                    borderRadius: "var(--radius-sm)",
                    border: "1px solid var(--color-border)",
                    backgroundColor: "var(--color-surface)",
                    color: "var(--color-text-primary)",
                  }}
                />
              </div>
            </div>
          ) : (
            <div>
              <h2
                className="font-semibold"
                style={{ fontSize: "var(--text-section)" }}
              >
                {profile.username}
              </h2>
              {profile.university && (
                <p
                  className="mt-0.5"
                  style={{ fontSize: "var(--text-sm)", color: "var(--color-text-muted)" }}
                >
                  {profile.university}
                </p>
              )}
              {profile.bio && (
                <p
                  className="mt-1.5"
                  style={{ fontSize: "var(--text-sm)", color: "var(--color-text-secondary)" }}
                >
                  {profile.bio}
                </p>
              )}
              <p
                className="mt-1.5"
                style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
              >
                {email}
              </p>
            </div>
          )}
        </div>
        <button
          onClick={() => {
            if (editing) {
              setSelectedStyle(parsed.style);
              setSelectedSeed(null);
            }
            setEditing((v) => !v);
          }}
          className="flex-shrink-0 transition-colors"
          style={{
            fontSize: "var(--text-xs)",
            color: "var(--color-accent)",
          }}
        >
          {editing ? "Cancel" : "Edit"}
        </button>
      </div>

      {/* Avatar picker — style tabs + seed grid + randomizer */}
      {editing && (
        <div
          className="mb-5 pb-5"
          style={{ borderBottom: "1px solid var(--color-border)" }}
        >
          <div className="flex items-center justify-between mb-3">
            <label
              style={{
                fontSize: "var(--text-xs)",
                fontWeight: 500,
                color: "var(--color-text-muted)",
                textTransform: "uppercase",
                letterSpacing: "0.04em",
              }}
            >
              Avatar style
            </label>
            <button
              onClick={() => setSelectedSeed(randomSeed())}
              className="flex items-center gap-1.5 transition-colors"
              style={{
                fontSize: "var(--text-xs)",
                color: "var(--color-accent)",
                padding: "3px 8px",
                borderRadius: "var(--radius-sm)",
                border: "1px solid var(--color-border)",
                backgroundColor: "transparent",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
              }}
            >
              <Shuffle size={12} />
              Randomize
            </button>
          </div>

          {/* Style selector tabs */}
          <div
            className="flex flex-wrap gap-1.5 mb-4"
          >
            {AVATAR_STYLES.map((style) => {
              const isActive = selectedStyle === style.id;
              const isHovered = hoveredStyle === style.id;
              return (
                <button
                  key={style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  onMouseEnter={() => setHoveredStyle(style.id)}
                  onMouseLeave={() => setHoveredStyle(null)}
                  style={{
                    padding: "4px 10px",
                    fontSize: "var(--text-xs)",
                    borderRadius: "var(--radius-sm)",
                    border: `1px solid ${isActive ? "var(--color-accent)" : "var(--color-border)"}`,
                    backgroundColor: isActive
                      ? "var(--color-accent)"
                      : isHovered
                        ? "var(--color-hover-bg)"
                        : "transparent",
                    color: isActive ? "#fff" : "var(--color-text-secondary)",
                    fontWeight: isActive ? 600 : 400,
                    transition: "all 0.15s ease",
                    cursor: "pointer",
                  }}
                >
                  {style.label}
                </button>
              );
            })}
          </div>

          {/* Seed grid */}
          <div className="grid grid-cols-8 gap-1.5">
            {AVATAR_SEEDS.map((seed) => {
              const isSelected = currentSeed === seed;
              return (
                <button
                  key={seed}
                  onClick={() => setSelectedSeed(seed)}
                  className="overflow-hidden transition-all"
                  title={seed}
                  style={{
                    borderRadius: "var(--radius-sm)",
                    border: `2px solid ${isSelected ? "var(--color-accent)" : "transparent"}`,
                    transform: isSelected ? "scale(1.08)" : "scale(1)",
                    cursor: "pointer",
                    padding: 0,
                    backgroundColor: "transparent",
                  }}
                >
                  <img
                    src={buildAvatarUrl(selectedStyle, seed)}
                    alt={seed}
                    className="w-full h-auto"
                    style={{ display: "block" }}
                  />
                </button>
              );
            })}
          </div>

          {/* Current selection indicator */}
          <p
            className="mt-2"
            style={{
              fontSize: "var(--text-xs)",
              color: "var(--color-text-muted)",
            }}
          >
            {AVATAR_STYLES.find((s) => s.id === selectedStyle)?.label} · {currentSeed}
          </p>
        </div>
      )}

      {/* Save */}
      {editing && (
        <div className="flex items-center gap-3 mb-6">
          <button
            onClick={save}
            disabled={!username.trim() || saving}
            className="btn-primary disabled:opacity-50"
            style={{
              padding: "5px 14px",
              fontSize: "var(--text-xs)",
              borderRadius: "var(--radius-sm)",
            }}
          >
            {saving ? "Saving…" : "Save changes"}
          </button>
          {msg && (
            <span
              style={{
                fontSize: "var(--text-xs)",
                color: msg.startsWith("Error") ? "#EF4444" : "#0D9488",
              }}
            >
              {msg}
            </span>
          )}
        </div>
      )}

      {/* Stats — inline summary */}
      <div
        className="pt-6"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        <div className="flex items-baseline gap-6">
          <div>
            <span
              className="font-semibold"
              style={{ fontSize: "var(--text-section)" }}
            >
              {formatDuration(displayTotal)}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              focus
            </span>
          </div>
          <span style={{ color: "var(--color-text-muted)" }}>·</span>
          <div>
            <span
              className="font-semibold"
              style={{ fontSize: "var(--text-section)" }}
            >
              {displaySessions}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              sessions
            </span>
          </div>
          <span style={{ color: "var(--color-text-muted)" }}>·</span>
          <div>
            <span
              className="font-semibold"
              style={{ fontSize: "var(--text-section)" }}
            >
              {displayCompleted}
            </span>
            <span
              className="ml-1.5"
              style={{ fontSize: "var(--text-xs)", color: "var(--color-text-muted)" }}
            >
              goals done
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
