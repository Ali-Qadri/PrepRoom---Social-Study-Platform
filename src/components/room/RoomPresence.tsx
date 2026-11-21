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
    <div className="p-4">
      <p className="section-label mb-3">
        Online · {members.length}
      </p>
      <div className="flex flex-wrap gap-2">
        {members.map((member) => (
          <div
            key={member.user_id}
            className="relative group"
            title={`${member.username} — ${member.status.replace("_", " ")}${member.goal ? ` · ${member.goal}` : ""}`}
          >
            <div className="relative">
              <img
                src={member.avatar_url ?? `https://api.dicebear.com/9.x/thumbs/svg?seed=${member.username}`}
                alt={member.username}
                className="w-9 h-9 rounded-full border-2 transition-all"
                style={{ borderColor: member.user_id === currentUserId ? "var(--color-accent)" : "transparent" }}
              />
              <span
                className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-background"
                style={{ backgroundColor: STATUS_COLOR[member.status] ?? "var(--color-text-muted)" }}
              />
            </div>
            {/* Tooltip */}
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
              <div
                className="rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap shadow-lg"
                style={{
                  background: "var(--color-elevated)",
                  border: "1px solid var(--color-border)",
                }}
              >
                <p className="font-medium text-text-primary">
                  {member.username}
                  {member.user_id === currentUserId && <span className="text-text-muted ml-1">(you)</span>}
                </p>
                {member.goal && (
                  <p className="text-text-muted mt-0.5 max-w-[160px] truncate">{member.goal}</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
