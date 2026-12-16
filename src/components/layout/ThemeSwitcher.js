"use client";

import { Check, MonitorCog } from "lucide-react";
import { Popover, PopoverItem } from "@/components/ui/Popover";
import { useTheme } from "./ThemeProvider";

export default function ThemeSwitcher() {
  const { choice, setTheme, themes } = useTheme();
  const current = choice === "system"
    ? "System"
    : themes.find((theme) => theme.id === choice)?.label || "Theme";

  return (
    <Popover
      label={`Theme: ${current}`}
      buttonClassName="border-border bg-surface text-text hover:bg-surface-2"
      align="right"
    >
      <button
        type="button"
        role="menuitem"
        onClick={() => setTheme("system")}
        className="hover:bg-surface-2 text-text flex w-full items-center gap-3 rounded-sm px-3 py-2.5 text-left text-sm"
      >
        <MonitorCog size={16} aria-hidden="true" />
        <span className="flex-1">System</span>
        {choice === "system" ? <Check size={15} aria-hidden="true" /> : null}
      </button>
      {themes.map((theme) => (
        <PopoverItem
          key={theme.id}
          onClick={() => setTheme(theme.id)}
          className="gap-3"
        >
          <span
            aria-hidden="true"
            className="border-border h-4 w-4 rounded-full border"
            style={{ backgroundColor: theme.swatch }}
          />
          <span className="flex-1">{theme.label}</span>
          {choice === theme.id ? <Check size={15} aria-hidden="true" /> : null}
        </PopoverItem>
      ))}
    </Popover>
  );
}
