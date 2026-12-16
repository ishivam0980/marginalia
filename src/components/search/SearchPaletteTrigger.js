"use client";

import Button from "@/components/ui/Button";

export default function SearchPaletteTrigger() {
  function openSearch() {
    window.dispatchEvent(new Event("open-search-palette"));
  }

  return (
    <Button
      variant="outline"
      size="sm"
      className="hidden h-11 items-center gap-2 lg:flex"
      aria-label="Open search"
      onClick={openSearch}
    >
      <span className="text-muted text-sm">Search</span>
      <kbd className="border-border bg-surface-2 text-muted hidden rounded-sm border px-1.5 py-0.5 font-mono text-[10px] lg:inline">
        Ctrl K
      </kbd>
    </Button>
  );
}
