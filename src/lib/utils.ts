import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDuration(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s > 0 ? `${s}s` : ""}`.trim();
  return `${s}s`;
}

export function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatRelativeTime(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString();
}

export function formatTimeStamp(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  if (isToday) {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  }
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function getRemainingSeconds(endsAt: string): number {
  const end = new Date(endsAt).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((end - now) / 1000));
}

export function getAvatarUrl(avatarSeed: string): string {
  return `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(avatarSeed)}&backgroundColor=transparent`;
}

export const ROOM_SUBJECTS = [
  "General Study",
  "Computer Science",
  "Mathematics",
  "Science",
  "Business",
  "Exam Preparation",
  "Assignment Help",
  "Language Learning",
  "Late Night Study",
] as const;

export const STUDY_INTERESTS = [
  "Computer Science",
  "Mathematics",
  "Science",
  "Business",
  "Engineering",
  "Languages",
  "Arts",
  "Other",
] as const;

export const COVER_THEMES = [
  { id: "purple", label: "Lavender", tile: "var(--tile-lavender)" },
  { id: "blue",   label: "Sky",      tile: "var(--tile-sky)" },
  { id: "green",  label: "Mint",     tile: "var(--tile-mint)" },
  { id: "amber",  label: "Butter",   tile: "var(--tile-butter)" },
  { id: "rose",   label: "Rose",     tile: "var(--tile-rose)" },
  { id: "slate",  label: "Stone",    tile: "var(--tile-stone)" },
] as const;

/** Soft tile colour for a room's cover theme (a CSS variable). */
export function coverTile(theme: string | null | undefined): string {
  if (theme === "peach") return "var(--tile-peach)";
  const found = COVER_THEMES.find((t) => t.id === theme);
  return found?.tile ?? "var(--tile-stone)";
}

/** Tile colour picked from any string (a subject, a goal) so it stays stable. */
const TILE_ROTATION = [
  "var(--tile-lavender)", "var(--tile-mint)", "var(--tile-butter)",
  "var(--tile-peach)", "var(--tile-sky)", "var(--tile-rose)",
];
export function tileFor(key: string | null | undefined): string {
  const k = key ?? "";
  let h = 0;
  for (let i = 0; i < k.length; i++) h = (h * 31 + k.charCodeAt(i)) >>> 0;
  return TILE_ROTATION[h % TILE_ROTATION.length];
}

export type CoverTheme = (typeof COVER_THEMES)[number]["id"];
