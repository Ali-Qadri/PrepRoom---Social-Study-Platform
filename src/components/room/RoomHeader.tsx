"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import Link from "next/link";
import type { Room } from "@/lib/supabase/types";

// Solid cover accent colors — no gradients
const COVER_COLORS: Record<string, string> = {
  purple: "#7C3AED",
  blue:   "#2563EB",
  green:  "#059669",
  amber:  "#D97706",
  rose:   "#E11D48",
  slate:  "#475569",
};

function coverColor(themeId: string): string {
  return COVER_COLORS[themeId] ?? COVER_COLORS.blue;
}

interface RoomHeaderProps {
  room: Room & { profiles: { id: string; username: string; avatar_url: string | null } };
  userRole: "owner" | "moderator" | "member";
  memberCount: number;
}

export function RoomHeader({ room, userRole, memberCount }: RoomHeaderProps) {
  const router = useRouter();
  const supabase = createClient();
  const [showMenu, setShowMenu] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const color = coverColor(room.cover_theme);

  const handleLeave = async () => {
    setLeaving(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("room_members")
        .delete()
        .eq("room_id", room.id)
        .eq("user_id", user.id);
    }
    router.push("/app/discover");
  };

  return (
    <header
      className="h-14 flex items-center px-4 gap-3 shrink-0"
      style={{
        borderBottom:    "1px solid var(--color-border)",
        backgroundColor: "var(--color-sidebar)",
      }}
    >
      {/* Back */}
      <Link
        href="/app/discover"
        className="p-1 -ml-1 rounded-md transition-colors"
        style={{ color: "var(--color-text-muted)" }}
        onMouseEnter={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-primary)")}
        onMouseLeave={(e) => ((e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-muted)")}
      >
        <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
          <path d="M11 4L6 9L11 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </Link>

      {/* Solid color dot instead of gradient */}
      <div
        className="w-7 h-7 rounded-lg shrink-0"
        style={{ backgroundColor: color }}
      />

      {/* Room info */}
      <div className="min-w-0 flex-1">
        <h1 className="text-sm font-semibold truncate" style={{ color: "var(--color-text-primary)" }}>
          {room.name}
        </h1>
        <div className="flex items-center gap-2">
          <span className="text-xs capitalize" style={{ color: "var(--color-text-muted)" }}>{room.subject}</span>
          <span style={{ color: "var(--color-text-muted)" }}>·</span>
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{memberCount} online</span>
          {room.mode === "voice" && (
            <>
              <span style={{ color: "var(--color-text-muted)" }}>·</span>
              <span className="text-xs" style={{ color: "var(--color-focus)" }}>🎙 Voice</span>
            </>
          )}
        </div>
      </div>

      {/* Mode badge */}
      <div
        className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium"
        style={{
          backgroundColor: room.mode === "silent" ? "var(--color-online-muted)" : "var(--color-focus-muted)",
          color:           room.mode === "silent" ? "var(--color-online)" : "var(--color-focus)",
        }}
      >
        <span
          className="w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: room.mode === "silent" ? "var(--color-online)" : "var(--color-focus)" }}
        />
        {room.mode === "silent" ? "Silent" : "Discussion"}
      </div>

      {/* Actions */}
      <div className="relative">
        <button
          onClick={() => setShowMenu((v) => !v)}
          className="p-1.5 rounded-lg transition-colors"
          style={{ color: "var(--color-text-muted)" }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)";
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
          }}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
            <circle cx="8" cy="3" r="1.5" />
            <circle cx="8" cy="8" r="1.5" />
            <circle cx="8" cy="13" r="1.5" />
          </svg>
        </button>

        {showMenu && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
            <div
              className="absolute right-0 top-full mt-1 z-20 rounded-xl shadow-xl overflow-hidden min-w-[160px]"
              style={{
                backgroundColor: "var(--color-elevated)",
                border:          "1px solid var(--color-border)",
              }}
            >
              {(userRole === "owner" || userRole === "moderator") && (
                <Link
                  href={`/app/room/${room.id}/settings`}
                  onClick={() => setShowMenu(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors"
                  style={{ color: "var(--color-text-secondary)" }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "var(--color-hover-bg)";
                    (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-primary)";
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
                    (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-secondary)";
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <circle cx="7" cy="7" r="2.5" />
                    <path d="M7 1v1.5M7 11.5V13M1 7h1.5M11.5 7H13M2.5 2.5l1 1M10.5 10.5l1 1M2.5 11.5l1-1M10.5 3.5l1-1" strokeLinecap="round" />
                  </svg>
                  Room settings
                </Link>
              )}
              <button
                onClick={() => {
                  setShowMenu(false);
                  navigator.clipboard.writeText(window.location.href);
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors"
                style={{ color: "var(--color-text-secondary)" }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)";
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)";
                }}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <rect x="4" y="4" width="8" height="9" rx="1.5" />
                  <path d="M4 3V2.5A1.5 1.5 0 012.5 1H3" strokeLinecap="round" />
                  <path d="M3 1h3.5A1.5 1.5 0 018 2.5V4" strokeLinecap="round" />
                </svg>
                Copy link
              </button>
              <div style={{ borderTop: "1px solid var(--color-border)" }} />
              <button
                onClick={() => { setShowMenu(false); handleLeave(); }}
                disabled={leaving}
                className="flex w-full items-center gap-2.5 px-3.5 py-2.5 text-sm transition-colors disabled:opacity-50"
                style={{ color: "var(--color-destructive)" }}
                onMouseEnter={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-destructive-muted)")}
                onMouseLeave={(e) => ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent")}
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M5 7h7M9 4l3 3-3 3" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M9 2H2a1 1 0 00-1 1v8a1 1 0 001 1h7" strokeLinecap="round" />
                </svg>
                Leave room
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
