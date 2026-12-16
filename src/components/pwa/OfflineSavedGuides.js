"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function OfflineSavedGuides() {
  const [guides, setGuides] = useState([]);
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const handler = (event) => {
      if (event.data?.type === "OFFLINE_GUIDES") setGuides(event.data.guides);
    };
    navigator.serviceWorker.addEventListener("message", handler);
    navigator.serviceWorker.ready.then((registration) => {
      registration.active?.postMessage({ type: "GET_OFFLINE_GUIDES" });
    });
    return () => navigator.serviceWorker.removeEventListener("message", handler);
  }, []);
  if (!guides.length) return <p className="text-muted mt-5 text-sm">No guides are saved for offline reading yet.</p>;
  return (
    <ul className="mt-5 space-y-2">
      {guides.map((slug) => (
        <li key={slug}>
          <Link href={`/guides/${slug}`} className="border-border block rounded-sm border px-3 py-2 text-sm capitalize">{slug.replaceAll("-", " ")}</Link>
        </li>
      ))}
    </ul>
  );
}
