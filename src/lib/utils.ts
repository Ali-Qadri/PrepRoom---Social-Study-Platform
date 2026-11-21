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
  { id: "purple", label: "Violet", bg: "from-purple-900/60 to-indigo-900/60" },
  { id: "blue", label: "Ocean", bg: "from-blue-900/60 to-cyan-900/60" },
  { id: "green", label: "Forest", bg: "from-emerald-900/60 to-teal-900/60" },
  { id: "amber", label: "Warm", bg: "from-amber-900/60 to-orange-900/60" },
  { id: "rose", label: "Rose", bg: "from-rose-900/60 to-pink-900/60" },
  { id: "slate", label: "Slate", bg: "from-slate-800/60 to-slate-900/60" },
] as const;

export function getCoverThemeClasses(theme: string): string {
  const found = COVER_THEMES.find((t) => t.id === theme);
  return found?.bg ?? COVER_THEMES[0].bg;
}

export type CoverTheme = (typeof COVER_THEMES)[number]["id"];
