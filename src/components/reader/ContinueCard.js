"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Card from "@/components/ui/Card";

export default function ContinueCard() {
  const [item, setItem] = useState(null);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem("interview-guides:last-visited") || "null");
      if (stored?.guideSlug && stored?.sectionSlug) {
        window.queueMicrotask(() => setItem(stored));
      }
    } catch {
      window.queueMicrotask(() => setItem(null));
    }
  }, []);

  if (!item) return null;
  return (
    <Card className="mt-8" hover>
      <Link
        href={`/guides/${item.guideSlug}/${item.sectionSlug}`}
        className="flex items-center justify-between gap-4"
      >
        <div>
          <p className="text-muted text-xs uppercase tracking-widest">Continue where you left off</p>
          <p className="font-heading text-text mt-2 text-xl font-semibold">{item.guideTitle}</p>
          <p className="text-muted mt-1 text-sm">{item.sectionTitle}</p>
        </div>
        <ArrowRight size={20} className="text-accent shrink-0" aria-hidden="true" />
      </Link>
    </Card>
  );
}
