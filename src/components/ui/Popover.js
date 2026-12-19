"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function PopoverItem({ children, onClick, className }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={cn(
        "hover:bg-surface-2 text-text flex w-full items-center rounded-sm px-3 py-2.5 text-left text-sm",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Popover({ label, ariaLabel, icon, iconAlways = false, children, buttonClassName, align = "left" }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  useEffect(() => {
    function handlePointer(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    }
    function handleKey(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("pointerdown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        aria-label={ariaLabel || (typeof label === "string" ? label : undefined)}
        className={cn(
          "border-border flex h-11 min-w-11 items-center gap-2 rounded-sm border px-3 text-sm",
          buttonClassName
        )}
      >
        {icon ? <span className={cn("inline-flex shrink-0", !iconAlways && "sm:hidden")}>{icon}</span> : null}
        <span className="hidden sm:inline">{label}</span>
        <ChevronDown size={15} className={cn("transition-transform", open && "rotate-180")} aria-hidden="true" />
      </button>
      {open ? (
        <div
          role="menu"
          className={cn(
            "bg-surface border-border absolute top-[calc(100%+0.5rem)] z-50 min-w-52 rounded-md border p-1.5 shadow-[0_16px_40px_rgba(0,0,0,.16)]",
            align === "right" ? "right-0" : "left-0"
          )}
          onClick={(event) => {
            const menuItem = event.target.closest('[role="menuitem"]');
            if (menuItem && !menuItem.closest("form")) setOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") setOpen(false);
          }}
        >
          {children}
        </div>
      ) : null}
    </div>
  );
}
