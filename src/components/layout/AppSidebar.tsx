"use client";

import { isRoomView } from "@/components/layout/isRoomView";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home, Compass, DoorOpen, BarChart3, Target, History, Settings, LogOut,
} from "lucide-react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { Logo } from "@/components/layout/Logo";

export const APP_NAV = [
  { href: "/app",          icon: Home,      label: "Home",          exact: true  },
  { href: "/app/discover", icon: Compass,   label: "Discover",      exact: false },
  { href: "/app/my-rooms", icon: DoorOpen,  label: "My rooms",      exact: false },
  { href: "/app/goals",    icon: Target,    label: "Goals",         exact: false },
  { href: "/app/history",  icon: History,   label: "Focus history", exact: false },
  { href: "/app/progress", icon: BarChart3, label: "Progress",      exact: false },
];

export function AppSidebar() {
  const pathname = usePathname();
  const router   = useRouter();
  const supabase = createClient();

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  const items = [...APP_NAV, { href: "/app/settings", icon: Settings, label: "Settings", exact: false }];

  if (isRoomView(pathname)) return null;

  return (
    <aside
      className="hidden lg:flex w-[248px] flex-shrink-0 flex-col px-5 py-7"
      style={{ backgroundColor: "var(--color-sidebar)" }}
    >
      <Link href="/app" className="px-2 mb-10 rounded-md focus-ring self-start" aria-label="PrepRoom home">
        <Logo />
      </Link>

      <nav className="flex-1 flex flex-col gap-1" aria-label="Main">
        {items.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={`nav-item ${active ? "nav-item-active" : ""}`}
            >
              {active && (
                <motion.span
                  layoutId="nav-pill"
                  className="absolute inset-0"
                  style={{
                    backgroundColor: "var(--color-surface)",
                    borderRadius: "var(--radius-md)",
                    boxShadow: "var(--shadow-card)",
                    border: "1px solid var(--color-border)",
                  }}
                  transition={{ type: "spring", stiffness: 500, damping: 40 }}
                />
              )}
              <item.icon className="relative w-[18px] h-[18px] flex-shrink-0" strokeWidth={1.75} />
              <span className="relative">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <button onClick={handleLogout} className="nav-item w-full text-left">
        <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />
        <span>Log out</span>
      </button>
    </aside>
  );
}
