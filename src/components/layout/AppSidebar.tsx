"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpen, Home, Compass, DoorOpen, BarChart2,
  Target, Clock, Settings, LogOut, ListTodo
} from "lucide-react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/supabase/types";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { TodoPanel } from "@/components/layout/TodoPanel";

const NAV = [
  { href: "/app",          icon: Home,      label: "Home",         exact: true  },
  { href: "/app/discover", icon: Compass,   label: "Discover",     exact: false },
  { href: "/app/my-rooms", icon: DoorOpen,  label: "My Rooms",     exact: false },
  { href: "/app/goals",    icon: Target,    label: "Goals",        exact: false },
  { href: "/app/history",  icon: Clock,     label: "Focus History",exact: false },
  { href: "/app/progress", icon: BarChart2, label: "Progress",     exact: false },
];

/* Per-icon hover keyframes — each icon gets a unique micro-interaction */
const iconHoverVariants: Record<string, Record<string, any>> = {
  Home:      { y: -2, scale: 1.15 },
  Compass:   { rotate: 45, scale: 1.1 },
  DoorOpen:  { x: 2, scale: 1.1 },
  Target:    { scale: 1.2 },
  Clock:     { rotate: -20, scale: 1.1 },
  BarChart2: { y: -2, scale: 1.15 },
  Settings:  { rotate: 90, scale: 1.1 },
  LogOut:    { x: 3, scale: 1.05 },
};

export function AppSidebar({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const router   = useRouter();
  const supabase = createClient();
  const [todoOpen, setTodoOpen] = useState(false);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <aside
      className="hidden md:flex w-52 flex-shrink-0 flex-col overflow-y-auto"
      style={{
        backgroundColor: "var(--color-sidebar)",
        borderRight:     "1px solid var(--color-border)",
      }}
    >
      {/* Logo */}
      <div
        className="flex items-center gap-2.5 px-4 h-14 flex-shrink-0"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <motion.div
          className="w-7 h-7 rounded-lg flex items-center justify-center"
          style={{ backgroundColor: "var(--color-accent)" }}
          whileHover={{ scale: 1.1, rotate: -5 }}
          transition={{ type: "spring", stiffness: 400, damping: 15 }}
        >
          <BookOpen className="w-3.5 h-3.5 text-white" />
        </motion.div>
        <span className="font-bold text-sm tracking-tight" style={{ color: "var(--color-text-primary)" }}>
          PrepRoom
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-3 px-2 space-y-0.5">
        {NAV.map((item) => {
          const active = isActive(item.href, item.exact);
          const hoverAnim = iconHoverVariants[item.icon.displayName ?? ""] ?? { scale: 1.1 };
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150 group"
              style={{
                color:           active ? "var(--color-accent)" : "var(--color-text-secondary)",
                backgroundColor: active ? "var(--color-accent-muted)" : "transparent",
                fontWeight:      active ? 500 : 400,
              }}
              onMouseEnter={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "var(--color-hover-bg)";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-primary)";
                }
              }}
              onMouseLeave={(e) => {
                if (!active) {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-secondary)";
                }
              }}
            >
              <motion.span
                className="flex-shrink-0 inline-flex"
                whileHover={hoverAnim}
                transition={{ type: "spring", stiffness: 400, damping: 12, duration: 0.2 }}
              >
                <item.icon
                  className="w-3.5 h-3.5"
                  style={{ color: active ? "var(--color-accent)" : undefined }}
                />
              </motion.span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Todo toggle */}
      <div className="px-2 pb-1">
        <button
          onClick={() => setTodoOpen(true)}
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150 w-full text-left"
          style={{
            color: todoOpen ? "var(--color-todo)" : "var(--color-text-secondary)",
            backgroundColor: todoOpen ? "var(--color-todo-muted)" : "transparent",
            fontWeight: todoOpen ? 500 : 400,
          }}
          onMouseEnter={(e) => {
            if (!todoOpen) {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-hover-bg)";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-primary)";
            }
          }}
          onMouseLeave={(e) => {
            if (!todoOpen) {
              (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-secondary)";
            }
          }}
        >
          <motion.span
            className="flex-shrink-0 inline-flex"
            whileHover={{ scale: 1.15, rotate: -5 }}
            transition={{ type: "spring", stiffness: 400, damping: 12 }}
          >
            <ListTodo className="w-3.5 h-3.5" />
          </motion.span>
          <span>Tasks</span>
        </button>
      </div>

      {/* Bottom */}
      <div
        className="px-2 py-3 space-y-0.5"
        style={{ borderTop: "1px solid var(--color-border)" }}
      >
        {/* Profile row */}
        <Link
          href="/app/profile"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150"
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
          <motion.span
            className="inline-flex flex-shrink-0"
            whileHover={{ scale: 1.15 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
          >
            <Avatar className="w-5 h-5">
              <AvatarImage src={profile.avatar_url ?? undefined} />
              <AvatarFallback className="text-[10px]">
                {profile.username.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </motion.span>
          <span className="truncate">{profile.username}</span>
        </Link>

        {/* Settings */}
        <Link
          href="/app/settings"
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150"
          style={{
            color:           isActive("/app/settings") ? "var(--color-accent)" : "var(--color-text-secondary)",
            backgroundColor: isActive("/app/settings") ? "var(--color-accent-muted)" : "transparent",
          }}
          onMouseEnter={(e) => {
            if (!isActive("/app/settings")) {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "var(--color-hover-bg)";
              (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-primary)";
            }
          }}
          onMouseLeave={(e) => {
            if (!isActive("/app/settings")) {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
              (e.currentTarget as HTMLAnchorElement).style.color = "var(--color-text-secondary)";
            }
          }}
        >
          <motion.span
            className="inline-flex flex-shrink-0"
            whileHover={{ rotate: 90, scale: 1.1 }}
            transition={{ type: "spring", stiffness: 300, damping: 12, duration: 0.3 }}
          >
            <Settings className="w-3.5 h-3.5" />
          </motion.span>
          <span>Settings</span>
        </Link>

        {/* Logout */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition-all duration-150 w-full text-left"
          style={{ color: "var(--color-text-muted)" }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "var(--color-destructive-muted)";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--color-destructive)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = "var(--color-text-muted)";
          }}
        >
          <motion.span
            className="inline-flex flex-shrink-0"
            whileHover={{ x: 3, scale: 1.05 }}
            transition={{ type: "spring", stiffness: 400, damping: 15 }}
          >
            <LogOut className="w-3.5 h-3.5" />
          </motion.span>
          <span>Logout</span>
        </button>
      </div>

      {/* Todo panel */}
      <TodoPanel open={todoOpen} onClose={() => setTodoOpen(false)} />
    </aside>
  );
}
