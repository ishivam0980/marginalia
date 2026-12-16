"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { useToast } from "@/components/ui/Toast";

const ThemeContext = createContext(null);
export const THEMES = [
  { id: "paper", label: "Paper", swatch: "#f5f0e6" },
  { id: "ink", label: "Ink", swatch: "#1a1816" },
  { id: "terminal", label: "Terminal", swatch: "#0c0f0c" },
  { id: "sepia", label: "Sepia", swatch: "#eadfc8" },
];

const THEME_META_COLORS = {
  paper: "#f5f0e6",
  ink: "#1a1816",
  terminal: "#0c0f0c",
  sepia: "#eadfc8",
};

function resolveTheme(value) {
  if (value === "system") {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper";
  }

  return value || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "ink" : "paper");
}

export function ThemeProvider({ children, user }) {
  const [choice, setChoice] = useState("system");
  const { toast } = useToast();

  useEffect(() => {
    const accountTheme = user?.theme;
    const localChoice = localStorage.getItem("theme");
    const initialChoice = accountTheme || localChoice || "system";
    document.documentElement.setAttribute("data-theme", resolveTheme(initialChoice));
    const resolved = resolveTheme(initialChoice);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META_COLORS[resolved] || THEME_META_COLORS.paper);
    window.queueMicrotask(() => setChoice(initialChoice));

    if (user && !accountTheme) {
      const themeToSave = localChoice && localChoice !== "system" ? localChoice : resolveTheme("system");
      fetch("/api/me/theme", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: themeToSave }),
      }).catch(() => {});
    }
  }, [user]);

  useEffect(() => {
    if (choice !== "system") return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      const resolved = resolveTheme("system");
      document.documentElement.setAttribute("data-theme", resolved);
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META_COLORS[resolved] || THEME_META_COLORS.paper);
    };
    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [choice]);

  async function setTheme(nextChoice) {
    setChoice(nextChoice);
    localStorage.setItem("theme", nextChoice);
    document.documentElement.setAttribute("data-theme", resolveTheme(nextChoice));
    const resolved = resolveTheme(nextChoice);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", THEME_META_COLORS[resolved] || THEME_META_COLORS.paper);
    window.dispatchEvent(new Event("theme-change"));

    if (user && nextChoice !== "system") {
      try {
        const response = await fetch("/api/me/theme", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ theme: nextChoice }),
        });
        if (!response.ok) throw new Error("Theme update failed");
      } catch {
        toast("Theme saved locally, but account sync failed.", "warning");
      }
    }
  }

  return (
    <ThemeContext.Provider value={{ choice, setTheme, themes: THEMES }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
