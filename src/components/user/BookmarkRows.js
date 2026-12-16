"use client";

import { useState } from "react";
import Link from "next/link";
import { BookmarkX } from "lucide-react";
import { toggleBookmarkAction } from "@/server/actions/user";
import { useToast } from "@/components/ui/Toast";

export default function BookmarkRows({ groups }) {
  const [items, setItems] = useState(groups);
  const { toast } = useToast();

  async function unbookmark(questionId) {
    const snapshot = items;
    setItems((current) =>
      current
        .map((group) => ({ ...group, items: group.items.filter((item) => item.id !== questionId) }))
        .filter((group) => group.items.length)
    );
    const result = await toggleBookmarkAction({ questionId });
    if (!result.ok) {
      setItems(snapshot);
      toast("Could not remove bookmark.", "warning");
    }
  }

  return (
    <div className="space-y-8">
      {items.map((group) => (
        <section key={group.guide.slug}>
          <h2 className="font-heading text-text mb-3 text-xl font-semibold">{group.guide.title}</h2>
          <div className="divide-border border-border divide-y rounded-md border">
            {group.items.map((item) => (
              <div key={item.id} className="flex items-start gap-3 px-4 py-4">
                {item.status ? (
                  <span
                    className={item.status === "learning" ? "bg-warning" : item.status === "confident" ? "bg-success" : "bg-danger"}
                    style={{ width: 8, height: 8, borderRadius: "999px", marginTop: 7, flexShrink: 0 }}
                  />
                ) : (
                  <span className="border-border mt-1.5 h-2 w-2 shrink-0 rounded-full border" />
                )}
                <Link href={`/guides/${group.guide.slug}/${item.section.slug}?q=${item.id}`} className="min-w-0 flex-1">
                  <p className="text-text text-sm font-medium">{item.question}</p>
                  <p className="text-muted mt-1 text-xs">{item.section.title}</p>
                </Link>
                <button
                  type="button"
                  onClick={() => unbookmark(item.id)}
                  className="text-muted hover:text-danger flex h-11 w-11 shrink-0 items-center justify-center rounded-sm"
                  aria-label="Remove bookmark"
                >
                  <BookmarkX size={17} aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
