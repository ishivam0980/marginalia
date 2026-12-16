"use client";

export default function RetryButton() {
  return (
    <button type="button" onClick={() => window.location.reload()} className="bg-accent text-accent-contrast mt-5 h-11 rounded-sm px-4 text-sm">
      Retry
    </button>
  );
}
