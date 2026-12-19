"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Brain, Columns2, Home, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const MOBILE_ITEMS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Guides", href: "/guides", icon: BookOpen },
  { label: "Cheatsheets", href: "/cheatsheets", icon: Columns2 },
  { label: "Practice", href: "/practice", icon: Brain },
  { label: "Search", href: "/search", icon: Search, isSearch: true },
];

export default function MobileNav() {
  const pathname = usePathname();

  function isItemActive(href) {
    if (href === "/") return pathname === "/";
    if (href === "/cheatsheets") {
      return pathname.startsWith("/cheatsheets") || pathname.includes("/cheatsheets");
    }
    if (href === "/guides") {
      return pathname.startsWith("/guides") && !pathname.includes("/cheatsheets");
    }
    return pathname.startsWith(href);
  }

  return (
    <nav
      aria-label="Mobile navigation"
      className="bg-surface/95 border-border fixed inset-x-0 bottom-0 z-40 border-t px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isItemActive(item.href);
          if (item.isSearch) {
            return (
              <button
                key={item.label}
                type="button"
                onClick={() => window.dispatchEvent(new Event("open-search-palette"))}
                className={cn(
                  "text-muted flex min-h-14 flex-col items-center justify-center gap-1 rounded-sm text-[11px]",
                  active && "text-accent"
                )}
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
      </div>
    </nav>
  );
}
