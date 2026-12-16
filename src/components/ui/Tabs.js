"use client";

import { useState } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function Tabs({ items, defaultValue, value, onChange, className }) {
  const [internal, setInternal] = useState(defaultValue || items[0]?.value);
  const active = value ?? internal;
  function select(next) {
    setInternal(next);
    onChange?.(next);
  }
  return (
    <div role="tablist" aria-label="Tabs" className={cn("border-border flex overflow-x-auto border-b", className)}>
      {items.map((item) => {
        const selected = active === item.value;
        const content = item.label;
        const classNameName = cn(
          "text-muted relative h-11 shrink-0 px-4 text-sm font-medium",
          selected && "text-text after:bg-accent after:absolute after:right-3 after:bottom-0 after:left-3 after:h-0.5 after:rounded-full"
        );
        if (item.href) {
          return (
            <Link
              key={item.value}
              href={item.href}
              role="tab"
              aria-selected={selected}
              className={cn(classNameName, "inline-flex items-center justify-center")}
            >
              {content}
            </Link>
          );
        }
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => select(item.value)}
            onKeyDown={(event) => {
              if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
              event.preventDefault();
              const index = items.findIndex((item) => item.value === active);
              const nextIndex = event.key === "ArrowRight"
                ? (index + 1) % items.length
                : (index - 1 + items.length) % items.length;
              select(items[nextIndex].value);
              event.currentTarget.parentElement?.querySelectorAll('[role="tab"]')[nextIndex]?.focus();
            }}
            className={cn(
              "text-muted relative h-11 shrink-0 px-4 text-sm font-medium",
              selected && "text-text after:bg-accent after:absolute after:right-3 after:bottom-0 after:left-3 after:h-0.5 after:rounded-full after:transition-transform"
            )}
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
