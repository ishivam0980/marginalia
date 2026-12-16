"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Home, LayoutDashboard, Search, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_ITEMS } from "@/config/nav";

const icons = {
  home: Home,
  "book-open": BookOpen,
  search: Search,
  "layout-dashboard": LayoutDashboard,
};

export default function MobileNav({ user }) {
  const pathname = usePathname();
  const items = NAV_ITEMS.filter((item) =>
    ["Home", "Guides", "Search", "Dashboard"].includes(item.label)
  );

  return (
    <nav
      aria-label="Mobile navigation"
      className="bg-surface/95 border-border fixed inset-x-0 bottom-0 z-40 border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
    >
      <div className="grid grid-cols-5">
        {items.map((item) => {
          const Icon = icons[item.icon];
          const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
          if (item.label === "Search") {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => window.dispatchEvent(new Event("open-search-palette"))}
                className="text-muted flex min-h-14 flex-col items-center justify-center gap-1 rounded-sm text-[11px]"
              >
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                {item.label}
              </button>
            );
          }
          return (
            <Link
              key={item.label}
              href={item.href}
              className={cn(
                "text-muted flex min-h-14 flex-col items-center justify-center gap-1 rounded-sm text-[11px]",
                active && "text-accent"
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
        <Link
          href={user ? "/dashboard" : "/signin"}
          className={cn(
            "text-muted flex min-h-14 flex-col items-center justify-center gap-1 rounded-sm text-[11px]",
            pathname === "/dashboard" && "text-accent"
          )}
        >
          <UserRound size={20} strokeWidth={1.8} aria-hidden="true" />
          Account
        </Link>
      </div>
    </nav>
  );
}
