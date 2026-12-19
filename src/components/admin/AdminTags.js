"use client";

import { useState } from "react";
import Modal from "@/components/ui/Modal";
import { Input, Select } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { EmptyState } from "@/components/ui/Supporting";
import { tagAction } from "@/server/actions/admin";

export default function AdminTags({ tags: initialTags }) {
  const [tags, setTags] = useState(initialTags);
  const [renameId, setRenameId] = useState(null);
  const [mergeId, setMergeId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [name, setName] = useState("");
  const [targetId, setTargetId] = useState("");
  const { toast } = useToast();

  async function run(action, payload) {
    const result = await tagAction({ action, ...payload });
    if (result.ok) window.location.reload();
    else toast(result.error, "warning");
  }

  if (!tags.length) {
    return (
      <EmptyState
        title="No tags yet"
        description="Tags appear here once questions are tagged in the editor or via import."
      />
    );
  }

  return (
    <div className="divide-border border-border divide-y rounded-md border">
      {tags.map((tag) => (
        <div key={tag.id} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-text text-sm font-semibold">{tag.name}</p>
            <p className="text-muted text-xs">{tag.count} questions</p>
          </div>
          <button type="button" onClick={() => { setRenameId(tag.id); setName(tag.name); }} className="border-border h-10 rounded-sm border px-3 text-sm">Rename</button>
          <button type="button" onClick={() => setMergeId(tag.id)} className="border-border h-10 rounded-sm border px-3 text-sm">Merge</button>
          <button type="button" onClick={() => setDeleteId(tag.id)} className="text-danger h-10 px-2 text-sm">Delete</button>
        </div>
      ))}
      <Modal open={Boolean(renameId)} onClose={() => setRenameId(null)} title="Rename tag">
        <Input value={name} onChange={(event) => setName(event.target.value)} />
        <div className="mt-5 flex justify-end"><button type="button" onClick={() => run("rename", { tagId: renameId, name })} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm">Rename</button></div>
      </Modal>
      <Modal open={Boolean(mergeId)} onClose={() => setMergeId(null)} title="Merge tag">
        <Select value={targetId} onChange={(event) => setTargetId(event.target.value)}>
          <option value="">Choose target</option>
          {tags.filter((tag) => tag.id !== mergeId).map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
        </Select>
        <div className="mt-5 flex justify-end"><button type="button" disabled={!targetId} onClick={() => run("merge", { tagId: mergeId, targetId })} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-60">Merge</button></div>
      </Modal>
      <Modal open={Boolean(deleteId)} onClose={() => setDeleteId(null)} title="Delete tag" description="This removes the tag from every question.">
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setDeleteId(null)} className="border-border h-11 rounded-sm border px-4 text-sm">Cancel</button>
          <button type="button" onClick={() => run("delete", { tagId: deleteId })} className="bg-danger text-accent-contrast h-11 rounded-sm px-4 text-sm">Delete</button>
        </div>
      </Modal>
    </div>
  );
}
