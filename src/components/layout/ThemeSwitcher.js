"use client";

import { Check, MonitorCog } from "lucide-react";
import { Popover, PopoverItem } from "@/components/ui/Popover";
import { useTheme } from "./ThemeProvider";

export default function ThemeSwitcher() {
  const { choice, setTheme, themes } = useTheme();
  const activeTheme = themes.find((theme) => theme.id === choice);
  const current = choice === "system" ? "System" : activeTheme?.label || "Theme";

  return (
    <Popover
      label={current}
      ariaLabel={`Theme: ${current}`}
      iconAlways
      icon={
        activeTheme ? (
          <span
            aria-hidden="true"
            className="border-border h-3.5 w-3.5 rounded-full border"
            style={{ backgroundColor: activeTheme.swatch }}
          />
        ) : (
          <MonitorCog size={15} aria-hidden="true" />
        )
      }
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
