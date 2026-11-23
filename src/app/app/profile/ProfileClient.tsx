"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { formatDuration } from "@/lib/utils";
import { Shuffle, Pencil, Check, GraduationCap, Mail } from "lucide-react";
import type { Profile } from "@/lib/supabase/types";
import { Page } from "@/components/layout/Page";

const AVATAR_STYLES = [
  { id: "thumbs", label: "Thumbs" },
  { id: "avataaars", label: "Avataaars" },
  { id: "bottts", label: "Bottts" },
  { id: "pixel-art", label: "Pixel art" },
  { id: "lorelei", label: "Lorelei" },
  { id: "notionists", label: "Notionists" },
  { id: "fun-emoji", label: "Faces" },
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
  const router = useRouter();
  const parsed = useMemo(() => parseAvatarUrl(profile.avatar_url), [profile.avatar_url]);

  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [university, setUniversity] = useState(profile.university ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [selectedStyle, setSelectedStyle] = useState(parsed.style);
  const [selectedSeed, setSelectedSeed] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const currentSeed = selectedSeed ?? (parsed.seed || profile.username);
  const currentAvatar = buildAvatarUrl(selectedStyle, currentSeed);

  const save = async () => {
    if (!username.trim()) return;
    setSaving(true);
    setMsg("");
    try {
      const { error } = await supabase
        .from("profiles")
        .update({
          username: username.trim(),
          university: university.trim() || null,
          bio: bio.trim() || null,
          avatar_url: buildAvatarUrl(selectedStyle, currentSeed),
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", profile.id);
      if (error) throw error;
      setMsg("Saved");
      setEditing(false);
      router.refresh();
      setTimeout(() => setMsg(""), 2000);
    } catch {
      setMsg("Couldn't save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setSelectedStyle(parsed.style);
    setSelectedSeed(null);
    setUsername(profile.username);
    setUniversity(profile.university ?? "");
    setBio(profile.bio ?? "");
    setEditing(false);
  };

  const stats = [
    { v: totalSeconds ? formatDuration(totalSeconds) : "0m", l: "Focus time", tile: "var(--tile-lavender)" },
    { v: String(totalSessions), l: "Sessions", tile: "var(--tile-mint)" },
    { v: String(completedGoals), l: "Goals done", tile: "var(--tile-peach)" },
  ];

  return (
    <Page className="max-w-[880px]">
      {/* Header card */}
      <section className="card rise overflow-hidden mb-6" aria-label="Profile">
        <div className="h-28 sm:h-32" style={{ backgroundColor: "var(--tile-butter)" }} />
        <div className="px-6 pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12">
            <motion.img
              key={currentAvatar}
              initial={{ scale: 0.92, opacity: 0.6 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 400, damping: 25 }}
              src={currentAvatar}
              alt=""
              className="w-24 h-24 rounded-[28px] flex-shrink-0"
              style={{ backgroundColor: "var(--color-surface)", border: "4px solid var(--color-surface)", boxShadow: "var(--shadow-card)" }}
            />
            {!editing ? (
              <button onClick={() => setEditing(true)} className="btn-secondary">
                <Pencil className="w-4 h-4" /> Edit profile
              </button>
            ) : (
              <div className="flex gap-2">
                <button onClick={cancel} className="btn-ghost" disabled={saving}>Cancel</button>
                <button onClick={save} disabled={!username.trim() || saving} className="btn-primary">
                  {saving ? "Saving" : "Save changes"}
                </button>
              </div>
            )}
          </div>

          {!editing ? (
            <div className="mt-4">
              <h1 style={{ fontSize: 26 }}>{profile.username}</h1>
              {profile.bio && (
                <p className="mt-2 max-w-[60ch]" style={{ color: "var(--color-text-secondary)" }}>{profile.bio}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm" style={{ color: "var(--color-text-muted)" }}>
                {profile.university && (
                  <span className="flex items-center gap-1.5"><GraduationCap className="w-4 h-4" aria-hidden="true" />{profile.university}</span>
                )}
                <span className="flex items-center gap-1.5"><Mail className="w-4 h-4" aria-hidden="true" />{email}</span>
              </div>
              {profile.study_interests?.length > 0 && (
                <ul className="mt-4 flex flex-wrap gap-2" aria-label="Studying">
                  {profile.study_interests.map((s) => (
                    <li key={s} className="tag" style={{ backgroundColor: "var(--color-sunken)", height: 28 }}>{s}</li>
                  ))}
                </ul>
              )}
              {msg && <p role="status" className="mt-3 text-[13px]" style={{ color: "var(--color-success)" }}>{msg}</p>}
            </div>
          ) : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="p-username" className="label">Username</label>
                <input id="p-username" className="input-base" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={30} />
              </div>
              <div>
                <label htmlFor="p-uni" className="label">School or university</label>
                <input id="p-uni" className="input-base" value={university} onChange={(e) => setUniversity(e.target.value)} placeholder="Optional" maxLength={80} />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="p-bio" className="label">Bio</label>
                <textarea id="p-bio" className="input-base resize-none" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} placeholder="What are you working towards?" maxLength={160} />
                <p className="mt-1 text-[12px] text-right num" style={{ color: "var(--color-text-muted)" }}>{bio.length}/160</p>
              </div>
              {msg && <p role="alert" className="sm:col-span-2 text-[13px]" style={{ color: "var(--color-error)" }}>{msg}</p>}
            </div>
          )}
        </div>
      </section>

      {/* Avatar picker */}
      <AnimatePresence>
        {editing && (
          <motion.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.22 }}
            className="card p-6 mb-6"
            aria-labelledby="avatar-title"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 id="avatar-title">Avatar</h2>
              <button onClick={() => setSelectedSeed(randomSeed())} className="btn-secondary" style={{ minHeight: 34 }}>
                <Shuffle className="w-3.5 h-3.5" /> Shuffle
              </button>
            </div>
            <div className="flex flex-wrap gap-2 mb-5" role="radiogroup" aria-label="Avatar style">
              {AVATAR_STYLES.map((style) => (
                <button
                  key={style.id}
                  role="radio"
                  aria-checked={selectedStyle === style.id}
                  aria-pressed={selectedStyle === style.id}
                  onClick={() => setSelectedStyle(style.id)}
                  className="chip"
                >
                  {style.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2" role="radiogroup" aria-label="Avatar">
              {AVATAR_SEEDS.map((seed) => {
                const isSelected = currentSeed === seed;
                return (
                  <button
                    key={seed}
                    role="radio"
                    aria-checked={isSelected}
                    aria-label={seed}
                    onClick={() => setSelectedSeed(seed)}
                    className="relative rounded-2xl overflow-hidden aspect-square"
                    style={{
                      backgroundColor: "var(--color-sunken)",
                      boxShadow: isSelected ? "0 0 0 2px var(--color-ink)" : "none",
                      transition: "box-shadow var(--dur-micro), transform var(--dur-micro)",
                    }}
                  >
                    <img src={buildAvatarUrl(selectedStyle, seed)} alt="" className="w-full h-full" />
                    {isSelected && (
                      <span className="absolute top-1 right-1 w-5 h-5 rounded-full flex items-center justify-center" style={{ backgroundColor: "var(--color-ink)", color: "var(--color-on-accent)" }}>
                        <Check className="w-3 h-3" strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* Stats */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4" aria-label="Your numbers">
        {stats.map((s, i) => (
          <div key={s.l} className={`tile rise rise-${i + 1} p-5 min-h-[112px] flex flex-col justify-between`} style={{ backgroundColor: s.tile }}>
            <span className="text-[13px]" style={{ color: "var(--color-text-secondary)" }}>{s.l}</span>
            <span className="num font-semibold" style={{ fontSize: 28, lineHeight: 1.1 }}>{s.v}</span>
          </div>
        ))}
      </section>
    </Page>
  );
}
