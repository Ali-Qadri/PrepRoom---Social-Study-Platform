"use client";

import { isRoomView } from "@/components/layout/isRoomView";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, DoorOpen, Target, BarChart3 } from "lucide-react";

const NAV_ITEMS = [
  { href: "/app",          icon: Home,      label: "Home",     exact: true  },
  { href: "/app/discover", icon: Compass,   label: "Discover", exact: false },
  { href: "/app/my-rooms", icon: DoorOpen,  label: "Rooms",    exact: false },
  { href: "/app/goals",    icon: Target,    label: "Goals",    exact: false },
  { href: "/app/progress", icon: BarChart3, label: "Progress", exact: false },
];

export function MobileNav() {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  if (isRoomView(pathname)) return null;

  return (
    <nav
      className="lg:hidden px-3 pb-3 pt-2"
      style={{ backgroundColor: "var(--color-background)" }}
      aria-label="Main"
    >
      <div
        className="flex items-center justify-around h-16 rounded-[22px]"
        style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)", boxShadow: "var(--shadow-float)" }}
      >
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className="flex flex-col items-center justify-center gap-1 min-w-[56px] h-14 rounded-2xl focus-ring"
              style={{ color: active ? "var(--color-text-primary)" : "var(--color-text-muted)" }}
            >
              <span
                className="inline-flex items-center justify-center w-10 h-7 rounded-full"
                style={{
                  backgroundColor: active ? "var(--color-hover-bg-md)" : "transparent",
                  transition: "background-color var(--dur-short)",
                }}
              >
                <item.icon className="w-[18px] h-[18px]" strokeWidth={1.75} />
              </span>
              <span className="text-[11px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
