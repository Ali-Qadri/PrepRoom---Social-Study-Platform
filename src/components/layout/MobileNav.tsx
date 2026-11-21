"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, DoorOpen, Target, User } from "lucide-react";

const NAV_ITEMS = [
  { href: "/app",          icon: Home,     label: "Home",    exact: true  },
  { href: "/app/discover", icon: Compass,  label: "Discover",exact: false },
  { href: "/app/my-rooms", icon: DoorOpen, label: "Rooms",   exact: false },
  { href: "/app/goals",    icon: Target,   label: "Goals",   exact: false },
  { href: "/app/profile",  icon: User,     label: "Profile", exact: false },
];

export function MobileNav() {
  const pathname = usePathname();

  function isActive(href: string, exact?: boolean) {
    if (exact) return pathname === href;
    return pathname.startsWith(href);
  }

  return (
    <nav
      className="md:hidden"
      style={{
        borderTop:       "1px solid var(--color-border)",
        backgroundColor: "var(--color-sidebar)",
      }}
    >
      <div className="flex items-center justify-around h-14">
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href, item.exact);
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1 px-3 py-2 min-w-0"
            >
              <item.icon
                className="w-5 h-5 transition-colors"
                style={{ color: active ? "var(--color-accent)" : "var(--color-text-muted)" }}
              />
              <span
                className="text-[10px] font-medium transition-colors"
                style={{ color: active ? "var(--color-accent)" : "var(--color-text-muted)" }}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
