"use client";

import { useState } from "react";
import Link from "next/link";
import { saveNoteAction } from "@/server/actions/user";
import { useToast } from "@/components/ui/Toast";

export default function NoteRows({ notes }) {
  const [items, setItems] = useState(notes);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const { toast } = useToast();

  function startEdit(item) {
    setEditing(item.id);
    setDraft(item.note);
  }

  async function save(itemId) {
    const snapshot = items;
    setItems((current) => current.map((item) => item.id === itemId ? { ...item, note: draft } : item));
    setEditing(null);
    const result = await saveNoteAction({ questionId: itemId, text: draft });
    if (!result.ok) {
      setItems(snapshot);
      toast("Could not save note.", "warning");
    }
  }

  async function remove(itemId) {
    const snapshot = items;
    setItems((current) => current.filter((item) => item.id !== itemId));
    const result = await saveNoteAction({ questionId: itemId, text: "" });
    if (!result.ok) {
      setItems(snapshot);
      toast("Could not delete note.", "warning");
    }
  }

  return (
    <div className="space-y-4">
      {items.map((item) => (
        <article key={item.id} className="border-border bg-surface rounded-md border p-5">
          <Link href={`/guides/${item.guide.slug}/${item.section.slug}?q=${item.id}`} className="text-text font-heading text-lg font-semibold">
            {item.question}
          </Link>
          {editing === item.id ? (
            <div className="mt-4">
              <textarea
                value={draft}
                maxLength={5000}
                onChange={(event) => setDraft(event.target.value)}
                className="border-border bg-surface text-text h-28 w-full resize-y rounded-sm border p-3 text-sm outline-none focus:ring-2 focus:ring-focus-ring"
              />
              <div className="mt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(null)} className="border-border h-10 rounded-sm border px-3 text-sm">Cancel</button>
                <button type="button" onClick={() => save(item.id)} className="bg-accent text-accent-contrast h-10 rounded-sm px-3 text-sm">Save</button>
              </div>
            </div>
          ) : (
            <p className="text-muted mt-3 line-clamp-3 text-sm leading-6 whitespace-pre-wrap">{item.note}</p>
          )}
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="text-muted text-xs">
              {item.guide.title} · {item.updatedAt ? new Date(item.updatedAt).toLocaleDateString() : ""}
            </p>
            {editing !== item.id ? (
              <div className="flex gap-2">
                <button type="button" onClick={() => startEdit(item)} className="text-accent h-10 px-2 text-sm">Edit</button>
                <button type="button" onClick={() => remove(item.id)} className="text-danger h-10 px-2 text-sm">Delete</button>
              </div>
            ) : null}
          </div>
        </article>
      ))}
    </div>
  );
}
