"use client";

import { useEffect, useState } from "react";
import { Download, Trash2 } from "lucide-react";

export default function GuideOfflineButton({ guideSlug, sections, cheatsheets }) {
  const [saved, setSaved] = useState(false);
  const [progress, setProgress] = useState("");
  const [size, setSize] = useState("");
  const [online, setOnline] = useState(false);

  useEffect(() => {
    const list = JSON.parse(localStorage.getItem("offline-guides") || "[]");
    window.queueMicrotask(() => setSaved(list.includes(guideSlug)));
  }, [guideSlug]);

  useEffect(() => {
    const updateOnline = () => setOnline(navigator.onLine);
    updateOnline();
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    return () => {
      window.removeEventListener("online", updateOnline);
      window.removeEventListener("offline", updateOnline);
    };
  }, []);

  async function saveGuide() {
    if (!("serviceWorker" in navigator)) return;
    setProgress("Saving...");
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type: "CACHE_GUIDE",
      slug: guideSlug,
      sections,
      cheatsheets,
    });
    const list = new Set(JSON.parse(localStorage.getItem("offline-guides") || "[]"));
    list.add(guideSlug);
    localStorage.setItem("offline-guides", JSON.stringify([...list]));
    setSaved(true);
    setProgress("Saved offline");
    if (navigator.storage?.estimate) {
      const estimate = await navigator.storage.estimate();
      setSize(`≈ ${Math.max(1, Math.round((estimate.usage || 0) / 1024 / 1024))} MB`);
    }
  }

  async function removeGuide() {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.ready;
      registration.active?.postMessage({ type: "REMOVE_GUIDE", slug: guideSlug });
    }
    const list = JSON.parse(localStorage.getItem("offline-guides") || "[]");
    localStorage.setItem("offline-guides", JSON.stringify(list.filter((slug) => slug !== guideSlug)));
    setSaved(false);
    setProgress("");
  }

  return (
    <div className="flex items-center gap-2">
      {saved ? (
        <button type="button" onClick={removeGuide} className="border-border text-muted flex h-11 items-center gap-2 rounded-sm border px-3 text-xs">
          <Trash2 size={15} aria-hidden="true" /> Remove
        </button>
      ) : (
        <button type="button" onClick={saveGuide} disabled={!online} className="border-border text-text flex h-11 items-center gap-2 rounded-sm border px-3 text-xs disabled:opacity-50">
          <Download size={15} aria-hidden="true" /> Save offline
        </button>
      )}
      {saved ? <span className="text-success text-xs">{progress || "Saved offline"} {size}</span> : null}
    </div>
  );
}
