"use client";

import { useSyncExternalStore } from "react";

const THEMES = [
  { id: "paper", label: "Paper" },
  { id: "ink", label: "Ink" },
  { id: "terminal", label: "Terminal" },
  { id: "sepia", label: "Sepia" },
];

function subscribe(callback) {
  window.addEventListener("theme-change", callback);
  return () => window.removeEventListener("theme-change", callback);
}

function getSnapshot() {
  return document.documentElement.getAttribute("data-theme") || "paper";
}

function getServerSnapshot() {
  return "paper";
}

export default function ThemeSwitcher() {
  const active = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function selectTheme(id) {
    document.documentElement.setAttribute("data-theme", id);
    localStorage.setItem("theme", id);
    window.dispatchEvent(new Event("theme-change"));
  }

  return (
    <div className="flex flex-wrap gap-2">
      {THEMES.map((t) => {
        const isCurrent = active === t.id;
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => selectTheme(t.id)}
            className={`border-border cursor-pointer rounded-sm border px-3 py-1.5 text-sm font-medium transition-colors ${
              isCurrent
                ? "bg-accent text-accent-contrast border-accent"
                : "bg-surface text-text hover:bg-surface-2"
            }`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
