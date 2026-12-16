"use client";

import { useState } from "react";
import { Input, Select, Textarea } from "@/components/ui/Fields";
import MarkdownEditor from "./MarkdownEditor";
import { useToast } from "@/components/ui/Toast";
import { cheatsheetAction } from "@/server/actions/admin";

export default function CheatsheetEditor({ item, guide }) {
  const [title, setTitle] = useState(item.title);
  const [slug, setSlug] = useState(item.slug);
  const [status, setStatus] = useState(item.status);
  const [bodyMd, setBodyMd] = useState(item.bodyMd || "");
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  async function save() {
    setSaving(true);
    const result = await cheatsheetAction({
      action: "update",
      id: item.id,
      guideId: guide.id,
      guideSlug: guide.slug,
      title,
      slug,
      bodyMd,
      tags: item.tags || [],
      status,
    });
    setSaving(false);
    toast(result.ok ? "Cheatsheet saved." : result.error, result.ok ? "success" : "warning");
  }

  return (
    <div>
      <div className="mb-5 grid gap-4 sm:grid-cols-2">
        <label className="text-text text-sm">Title
          <Input className="mt-2" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="text-text text-sm">Slug
          <Input className="mt-2" value={slug} onChange={(event) => setSlug(event.target.value)} />
        </label>
        <label className="text-text text-sm">Status
          <Select className="mt-2" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
          </Select>
        </label>
      </div>
      <MarkdownEditor value={bodyMd} onChange={setBodyMd} label="Cheatsheet" />
      <div className="mt-5 flex justify-end">
        <button type="button" onClick={save} disabled={saving} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-60">{saving ? "Saving..." : "Save cheatsheet"}</button>
      </div>
    </div>
  );
}
