"use client";

import { isRoomView } from "@/components/layout/isRoomView";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useState } from "react";
import { Search, ListTodo, Moon, Sun } from "lucide-react";
import type { Profile } from "@/lib/supabase/types";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { TodoPanel } from "@/components/layout/TodoPanel";
import { Logo } from "@/components/layout/Logo";
import { useTheme } from "@/lib/theme";

export function AppTopbar({ profile }: { profile: Profile }) {
  const router = useRouter();
  const pathname = usePathname();
  const [todoOpen, setTodoOpen] = useState(false);
  const [q, setQ] = useState("");
  const { resolvedTheme, setTheme } = useTheme();

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const term = q.trim();
    router.push(term ? `/app/discover?q=${encodeURIComponent(term)}` : "/app/discover");
  }

  if (isRoomView(pathname)) return null;

  return (
    <header className="flex items-center gap-3 h-[76px] px-5 md:px-8 lg:px-10 flex-shrink-0">
      <Link href="/app" className="lg:hidden rounded-md focus-ring" aria-label="PrepRoom home">
        <Logo showWord={false} />
      </Link>

      <form onSubmit={onSearch} role="search" className="relative flex-1 max-w-[420px]">
        <Search
          className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none"
          style={{ color: "var(--color-text-muted)" }}
          aria-hidden="true"
        />
        <label htmlFor="global-search" className="sr-only">Search rooms</label>
        <input
          id="global-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search rooms by name or topic"
          className="input-base"
          style={{ paddingLeft: 42, borderRadius: "var(--radius-pill)", borderColor: "var(--color-border)" }}
        />
      </form>

      <div className="ml-auto flex items-center gap-2">
        <button
          onClick={() => setTodoOpen(true)}
          className="icon-btn"
          aria-label="Open tasks"
          title="Tasks"
        >
          <ListTodo className="w-[18px] h-[18px]" strokeWidth={1.75} />
        </button>
        <button
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="icon-btn hidden sm:inline-flex"
          aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          title="Theme"
        >
          {resolvedTheme === "dark"
            ? <Sun className="w-[18px] h-[18px]" strokeWidth={1.75} />
            : <Moon className="w-[18px] h-[18px]" strokeWidth={1.75} />}
        </button>
        <Link
          href="/app/profile"
          className="flex items-center gap-2.5 h-10 pl-1 pr-1 sm:pr-4 rounded-full focus-ring"
          style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)" }}
        >
          <Avatar className="w-8 h-8" style={{ backgroundColor: "var(--tile-butter)" }}>
            <AvatarImage src={profile.avatar_url ?? undefined} alt="" />
            <AvatarFallback className="text-xs">{profile.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline text-sm font-medium max-w-[120px] truncate">{profile.username}</span>
        </Link>
      </div>

      <TodoPanel open={todoOpen} onClose={() => setTodoOpen(false)} />
    </header>
  );
}
