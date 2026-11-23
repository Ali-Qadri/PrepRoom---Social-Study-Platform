"use client";

import type { PresenceUser } from "@/lib/supabase/types";

interface RoomPresenceProps {
  members: PresenceUser[];
  currentUserId: string;
}

const STATUS_COLOR: Record<string, string> = {
  studying: "var(--color-online)",
  break: "var(--color-break)",
  away: "var(--color-text-muted)",
  in_voice: "var(--color-focus)",
};

export function RoomPresence({ members, currentUserId }: RoomPresenceProps) {
  if (members.length === 0) return null;

  return (
    <section className="card p-5" aria-label="People here">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-[15px]">Here now</h2>
        <span className="text-[13px] num" style={{ color: "var(--color-text-muted)" }}>{members.length}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {members.map((member) => (
          <div
            key={member.user_id}
            className="relative group"
            title={`${member.username} (${member.status.replace("_", " ")})${member.goal ? `: ${member.goal}` : ""}`}
          >
            <div className="relative">
              <img
                src={member.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${member.username}`}
                alt={member.username}
                className="w-10 h-10 rounded-full"
                style={{ backgroundColor: "var(--tile-stone)", boxShadow: member.user_id === currentUserId ? "0 0 0 2px var(--color-surface), 0 0 0 4px var(--color-ink)" : "none" }}
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2"
                style={{ borderColor: "var(--color-surface)", backgroundColor: STATUS_COLOR[member.status] ?? "var(--color-text-muted)" }}
              />
            </div>
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              <div
                className="rounded-xl px-3 py-2 text-xs whitespace-nowrap"
                style={{ background: "var(--color-inverse)", color: "var(--color-on-inverse)", boxShadow: "var(--shadow-float)" }}
              >
                <p className="font-medium">
                  {member.username}
                  {member.user_id === currentUserId && <span className="ml-1 opacity-60">(you)</span>}
                </p>
                {member.goal && (
                  <p className="mt-0.5 max-w-[160px] truncate opacity-70">{member.goal}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
