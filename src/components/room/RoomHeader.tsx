"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowLeft, MoreHorizontal, Settings, Link2, LogOut, Mic, MessageSquare, VolumeX, Check } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { coverTile } from "@/lib/utils";
import type { Room } from "@/lib/supabase/types";

interface RoomHeaderProps {
  room: Room & { profiles: { id: string; username: string; avatar_url: string | null } };
  userRole: "owner" | "moderator" | "member";
  memberCount: number;
}

const MODE_META: Record<string, { label: string; icon: typeof Mic }> = {
  silent: { label: "Silent", icon: VolumeX },
  discussion: { label: "Discussion", icon: MessageSquare },
  voice: { label: "Voice", icon: Mic },
};

export function RoomHeader({ room, userRole, memberCount }: RoomHeaderProps) {
  const router = useRouter();
  const supabase = createClient();
  const [showMenu, setShowMenu] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const mode = MODE_META[room.mode] ?? MODE_META.silent;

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

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {}
  };

  return (
    <header className="flex items-center gap-3 px-4 md:px-6 h-[72px] shrink-0">
      <Link href="/app" className="icon-btn" aria-label="Back to home">
        <ArrowLeft className="w-[18px] h-[18px]" />
      </Link>

      <span
        className="w-10 h-10 rounded-[14px] shrink-0 flex items-center justify-center font-semibold"
        style={{ backgroundColor: coverTile(room.cover_theme) }}
        aria-hidden="true"
      >
        {room.name.charAt(0).toUpperCase()}
      </span>

      <div className="min-w-0 flex-1">
        <h1 className="text-[16px] md:text-[17px] font-semibold truncate leading-tight">{room.name}</h1>
        <p className="text-[13px] truncate num" style={{ color: "var(--color-text-muted)" }}>
          {room.subject}, {memberCount} here now
        </p>
      </div>

      <span className="tag hidden sm:inline-flex" style={{ height: 32, padding: "0 12px", border: "1px solid var(--color-border)" }}>
        <mode.icon className="w-3.5 h-3.5" aria-hidden="true" />
        {mode.label}
      </span>

      <button onClick={copyLink} className="btn-secondary hidden md:inline-flex" style={{ minHeight: 40 }}>
        {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
        {copied ? "Copied" : "Invite"}
      </button>

      <div className="relative">
        <button
          onClick={() => setShowMenu((v) => !v)}
          className="icon-btn"
          aria-label="Room options"
          aria-expanded={showMenu}
          aria-haspopup="menu"
        >
          <MoreHorizontal className="w-[18px] h-[18px]" />
        </button>

        <AnimatePresence>
          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <motion.div
                role="menu"
                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-full mt-2 z-20 p-1.5 min-w-[200px] rounded-[18px] origin-top-right"
                style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-float)" }}
              >
                {(userRole === "owner" || userRole === "moderator") && (
                  <Link
                    role="menuitem"
                    href={`/app/room/${room.id}/settings`}
                    onClick={() => setShowMenu(false)}
                    className="flex items-center gap-2.5 h-10 px-3 rounded-xl text-sm hover-bg-row"
                  >
                    <Settings className="w-4 h-4" /> Room settings
                  </Link>
                )}
                <button
                  role="menuitem"
                  onClick={() => { setShowMenu(false); copyLink(); }}
                  className="flex w-full items-center gap-2.5 h-10 px-3 rounded-xl text-sm hover-bg-row"
                >
                  <Link2 className="w-4 h-4" /> Copy invite link
                </button>
                <div className="my-1 h-px" style={{ backgroundColor: "var(--color-border)" }} />
                <button
                  role="menuitem"
                  onClick={() => { setShowMenu(false); handleLeave(); }}
                  disabled={leaving}
                  className="flex w-full items-center gap-2.5 h-10 px-3 rounded-xl text-sm hover-bg-row disabled:opacity-50"
                  style={{ color: "var(--color-destructive)" }}
                >
                  <LogOut className="w-4 h-4" /> Leave room
                </button>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
