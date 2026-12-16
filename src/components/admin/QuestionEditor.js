"use client";

import { useEffect, useRef, useState } from "react";
import { diffLines } from "diff";
import { useRouter } from "next/navigation";
import Modal from "@/components/ui/Modal";
import MarkdownEditor from "./MarkdownEditor";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import { Input, Textarea, Select } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { saveQuestionAction, deleteQuestionAction, restoreRevisionAction } from "@/server/actions/admin";

export default function QuestionEditor({ data, sections, tags, guide, revisions: initialRevisions }) {
  const router = useRouter();
  const existing = data?.question;
  const [form, setForm] = useState({
    section: existing?.section || sections[0]?.id || "",
    question: existing?.question || "",
    answerMd: existing?.answerMd || "",
    hook: existing?.hook || "",
    difficulty: existing?.difficulty || "",
    tags: existing?.tags || [],
    status: existing?.status || "draft",
  });
  const [tagInput, setTagInput] = useState("");
  const [reason, setReason] = useState("");
  const [reasonOpen, setReasonOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [selectedRevision, setSelectedRevision] = useState(null);
  const [previewCard, setPreviewCard] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const initial = useRef(JSON.stringify(form));
  const { toast } = useToast();

  useEffect(() => {
    setDirty(JSON.stringify(form) !== initial.current);
  }, [form]);

  useEffect(() => {
    function guard(event) {
      if (!dirty) return;
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty]);

  useEffect(() => {
    function shortcut(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        save(false);
      }
    }
    window.addEventListener("keydown", shortcut);
    return () => window.removeEventListener("keydown", shortcut);
  });

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save(savePublish) {
    if (!form.question.trim()) {
      toast("Question text is required.", "warning");
      return;
    }
    setSaving(true);
    const result = await saveQuestionAction({
      id: existing?.id,
      ...form,
      difficulty: form.difficulty || null,
      reason,
      savePublish,
    });
    setSaving(false);
    if (result.ok) {
      initial.current = JSON.stringify(form);
      setDirty(false);
      toast(savePublish ? "Question saved and published." : "Question saved.", "success");
      if (!existing?.id) router.push(`/admin/questions/${result.data.id}`);
    } else {
      toast(result.error, "warning");
    }
  }

  async function removeQuestion() {
    const result = await deleteQuestionAction({ id: existing.id, guideSlug: guide.slug });
    if (result.ok) router.push(`/admin/guides/${guide.slug}`);
    else toast(result.error, "warning");
  }

  function addTag(value) {
    const next = value.trim();
    if (next && !form.tags.includes(next)) update("tags", [...form.tags, next]);
    setTagInput("");
  }

  async function restore() {
    if (!selectedRevision) return;
    const result = await restoreRevisionAction({
      questionId: existing.id,
      revisionId: selectedRevision.id,
      guideSlug: guide.slug,
    });
    if (result.ok) window.location.reload();
    else toast(result.error, "warning");
  }

  const diff = selectedRevision
    ? diffLines(
        `${selectedRevision.snapshot?.question || ""}\n\n${selectedRevision.snapshot?.answerMd || ""}`,
        `${form.question}\n\n${form.answerMd}`
      )
    : [];

  return (
    <div>
      <div className="mb-5 grid gap-4 lg:grid-cols-2">
        <label className="text-text text-sm">Section
          <Select className="mt-2" value={form.section} onChange={(event) => update("section", event.target.value)}>
            {sections.map((section) => <option key={section.id} value={section.id}>{section.title}</option>)}
          </Select>
        </label>
        <label className="text-text text-sm">Difficulty
          <Select className="mt-2" value={form.difficulty} onChange={(event) => update("difficulty", event.target.value)}>
            <option value="">None</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </Select>
        </label>
      </div>

      <label className="text-text mb-5 block text-sm">Question (inline markdown)
        <Textarea className="mt-2 font-mono" value={form.question} onChange={(event) => update("question", event.target.value)} />
      </label>

      <div className="mb-5">
        <p className="text-text mb-2 text-sm">Tags</p>
        <div className="flex flex-wrap gap-2">
          {form.tags.map((tag) => (
            <button key={tag} type="button" onClick={() => update("tags", form.tags.filter((item) => item !== tag))} className="border-border bg-surface-2 text-muted h-8 rounded-full border px-3 text-xs">
              {tag} ×
            </button>
          ))}
        </div>
        <div className="mt-2 flex gap-2">
          <Input list="admin-tags" value={tagInput} onChange={(event) => setTagInput(event.target.value)} onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addTag(tagInput);
            }
          }} placeholder="Add tag" />
          <datalist id="admin-tags">{tags.map((tag) => <option key={tag} value={tag} />)}</datalist>
          <button type="button" onClick={() => addTag(tagInput)} className="border-border h-11 rounded-sm border px-3 text-sm">Add</button>
        </div>
      </div>

      <label className="text-text mb-5 block text-sm">Hook
        <Textarea className="mt-2" value={form.hook} onChange={(event) => update("hook", event.target.value)} />
      </label>

      <div className="mb-5">
        <p className="text-text mb-2 text-sm">Answer</p>
        <MarkdownEditor value={form.answerMd} onChange={(value) => update("answerMd", value)} label="Answer" />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-border pt-5">
        <Select className="w-36" value={form.status} onChange={(event) => update("status", event.target.value)}>
          <option value="draft">Draft</option>
          <option value="published">Published</option>
        </Select>
        <button type="button" onClick={() => setReasonOpen((value) => !value)} className="text-muted h-11 px-2 text-sm">Reason</button>
        {existing?.id ? (
          <button type="button" onClick={() => setHistoryOpen(true)} className="border-border h-11 rounded-sm border px-3 text-sm">History</button>
        ) : null}
        <button type="button" onClick={() => setPreviewCard(true)} className="border-border h-11 rounded-sm border px-3 text-sm">Preview as reader card</button>
        {existing?.id ? (
          <button type="button" onClick={() => setDeleteOpen(true)} className="text-danger ml-auto h-11 px-3 text-sm">Delete</button>
        ) : null}
        <button type="button" onClick={() => save(false)} disabled={saving} className="border-border h-11 rounded-sm border px-4 text-sm disabled:opacity-60">Save</button>
        <button type="button" onClick={() => save(true)} disabled={saving} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-60">Save and publish</button>
      </div>
      {reasonOpen ? (
        <Input className="mt-3" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="Reason for change" maxLength={500} />
      ) : null}

      <Modal open={Boolean(previewCard)} onClose={() => setPreviewCard(false)} title="Reader card preview" className="max-w-3xl">
        <article className="border-border rounded-md border p-5">
          <MarkdownRenderer>{form.question}</MarkdownRenderer>
          <div className="border-border mt-5 border-t pt-5">
            <MarkdownRenderer>{form.answerMd}</MarkdownRenderer>
            {form.hook ? <MarkdownRenderer>{form.hook}</MarkdownRenderer> : null}
          </div>
        </article>
      </Modal>

      {existing?.id ? (
        <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Version history" className="max-w-4xl">
          <div className="grid gap-4 md:grid-cols-[240px_1fr]">
            <div className="divide-border border-border divide-y rounded-sm border">
              {initialRevisions.map((revision) => (
                <button key={revision.id} type="button" onClick={() => setSelectedRevision(revision)} className="w-full px-3 py-3 text-left">
                  <p className="text-text text-sm font-semibold">v{revision.version}</p>
                  <p className="text-muted mt-1 text-xs">{revision.editedBy || "Admin"} · {revision.reason || "No reason"}</p>
                </button>
              ))}
            </div>
            <div className="max-h-[420px] overflow-auto rounded-sm border border-border p-3 font-mono text-xs">
              {diff.map((part, index) => (
                <span key={index} className={part.added ? "bg-success/20 text-success" : part.removed ? "bg-danger/20 text-danger" : ""}>
                  {part.value}
                </span>
              ))}
            </div>
          </div>
          {selectedRevision ? (
            <div className="mt-4 flex justify-end">
              <button type="button" onClick={restore} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm">Restore v{selectedRevision.version}</button>
            </div>
          ) : null}
        </Modal>
      ) : null}
      {existing?.id ? (
        <Modal open={deleteOpen} onClose={() => setDeleteOpen(false)} title="Delete question" description="This also deletes its user states and version history.">
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDeleteOpen(false)} className="border-border h-11 rounded-sm border px-4 text-sm">Cancel</button>
            <button type="button" onClick={removeQuestion} className="bg-danger text-accent-contrast h-11 rounded-sm px-4 text-sm">Delete question</button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
