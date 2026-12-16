"use client";

import { useState } from "react";
import Link from "next/link";
import { DndContext, PointerSensor, KeyboardSensor, closestCenter, useSensor, useSensors } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ExternalLink, GripVertical, Plus, Trash2 } from "lucide-react";
import Card from "@/components/ui/Card";
import Modal from "@/components/ui/Modal";
import { Input, Textarea, Select } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { updateGuideAction, sectionAction, reorderQuestionsAction, cheatsheetAction } from "@/server/actions/admin";

function SortableSection({ section, guide, children }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: section.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}>
      <Card hover={false} className="p-3 sm:p-4">
        <div className="flex items-center gap-2">
          <button type="button" {...attributes} {...listeners} className="text-muted flex h-11 w-8 shrink-0 cursor-grab items-center justify-center" aria-label={`Drag ${section.title}`}>
            <GripVertical size={18} aria-hidden="true" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-text font-semibold">{section.title}</p>
            <p className="text-muted text-xs">{section.questions.length} questions</p>
          </div>
          {children}
        </div>
      </Card>
    </div>
  );
}

function SortableQuestion({ question }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: question.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="border-border flex min-h-14 items-center border-b last:border-b-0">
      <button type="button" {...attributes} {...listeners} className="text-muted flex h-11 w-8 shrink-0 cursor-grab items-center justify-center" aria-label={`Drag ${question.question}`}>
        <GripVertical size={16} aria-hidden="true" />
      </button>
      <Link href={`/admin/questions/${question.id}`} className="hover:bg-surface-2 flex min-w-0 flex-1 items-center justify-between px-3 py-3 text-sm">
        <span className="text-text line-clamp-1">{question.question}</span>
        <span className="text-muted ml-3 shrink-0 text-xs">{question.status} · {question.difficulty || "none"}</span>
      </Link>
    </div>
  );
}

function SortableCheatsheet({ item, guide, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className="border-border flex items-center gap-3 border-b px-3 py-3 last:border-b-0">
      <button type="button" {...attributes} {...listeners} className="text-muted flex h-11 w-8 shrink-0 cursor-grab items-center justify-center" aria-label={`Drag ${item.title}`}>
        <GripVertical size={16} aria-hidden="true" />
      </button>
      <Link href={`/admin/cheatsheets/${item.id}`} className="text-text min-w-0 flex-1 text-sm font-semibold">{item.title}</Link>
      {item.status === "published" ? (
        <a href={`/guides/${guide.slug}/cheatsheets/${item.slug}`} target="_blank" rel="noopener noreferrer" className="text-muted hover:text-text flex h-11 w-11 items-center justify-center" aria-label={`Open ${item.title}`}>
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      ) : null}
      <span className="text-muted text-xs">{item.status}</span>
      <button type="button" onClick={() => onDelete(item)} className="text-danger flex h-11 w-11 items-center justify-center" aria-label={`Delete ${item.title}`}>
        <Trash2 size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

export default function AdminGuideEditor({ data }) {
  const [guide, setGuide] = useState(data.guide);
  const [sections, setSections] = useState(data.sections);
  const [deleteSection, setDeleteSection] = useState(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [saving, setSaving] = useState(false);
  const [cheatsheets, setCheatsheets] = useState(data.cheatsheets || []);
  const [cheatsheetTitle, setCheatsheetTitle] = useState("");
  const { toast } = useToast();
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  async function saveGuide() {
    setSaving(true);
    const result = await updateGuideAction({
      slug: guide.slug,
      title: guide.title,
      description: guide.description || "",
      status: guide.status,
    });
    setSaving(false);
    toast(result.ok ? "Guide saved." : result.error, result.ok ? "success" : "warning");
  }

  async function createSection() {
    const result = await sectionAction({
      action: "create",
      guideId: guide.id,
      title: newTitle,
    });
    if (result.ok) window.location.reload();
    else toast(result.error, "warning");
  }

  async function deleteSelectedSection() {
    const result = await sectionAction({ action: "delete", sectionId: deleteSection.id });
    if (result.ok) {
      setSections((current) => current.filter((item) => item.id !== deleteSection.id));
      setDeleteSection(null);
      toast("Section deleted.", "success");
    } else toast(result.error, "warning");
  }

  async function sectionDrag(event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const snapshot = sections;
    const oldIndex = sections.findIndex((item) => item.id === active.id);
    const newIndex = sections.findIndex((item) => item.id === over.id);
    const next = arrayMove(sections, oldIndex, newIndex);
    setSections(next);
    const result = await sectionAction({
      action: "reorder",
      guideId: guide.id,
      orderedIds: next.map((item) => item.id),
    });
    if (!result.ok) {
      setSections(snapshot);
      toast("Could not reorder sections.", "warning");
    }
  }

  async function updateSectionStatus(section, status) {
    const result = await sectionAction({
      action: "update",
      sectionId: section.id,
      title: section.title,
      status,
    });
    if (result.ok) {
      setSections((current) => current.map((item) => item.id === section.id ? { ...item, status } : item));
      toast("Section updated.", "success");
    } else toast(result.error, "warning");
  }

  async function reorderQuestionList(sectionId, orderedIds) {
    const result = await reorderQuestionsAction({
      sectionId,
      orderedIds,
      guideSlug: guide.slug,
    });
    if (!result.ok) toast(result.error, "warning");
  }

  async function questionDrag(sectionId, event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const section = sections.find((item) => item.id === sectionId);
    if (!section) return;
    const oldIndex = section.questions.findIndex((item) => item.id === active.id);
    const newIndex = section.questions.findIndex((item) => item.id === over.id);
    const nextQuestions = arrayMove(section.questions, oldIndex, newIndex);
    setSections((current) => current.map((item) => item.id === sectionId ? { ...item, questions: nextQuestions } : item));
    const result = await reorderQuestionList(sectionId, nextQuestions.map((item) => item.id));
  }

  async function createCheatsheet() {
    let slug = cheatsheetTitle.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "cheatsheet";
    let candidate = slug;
    let counter = 1;
    while (cheatsheets.some((item) => item.slug === candidate)) {
      candidate = `${slug}-${counter}`;
      counter += 1;
    }
    slug = candidate;
    const result = await cheatsheetAction({
      action: "create",
      guideId: guide.id,
      guideSlug: guide.slug,
      title: cheatsheetTitle,
      slug,
      bodyMd: "",
      tags: [],
      status: "draft",
    });
    if (result.ok) window.location.reload();
    else toast(result.error, "warning");
  }

  async function deleteCheatsheet(item) {
    const result = await cheatsheetAction({
      action: "delete",
      id: item.id,
      guideId: guide.id,
      guideSlug: guide.slug,
    });
    if (result.ok) {
      setCheatsheets((current) => current.filter((entry) => entry.id !== item.id));
      toast("Cheatsheet deleted.", "success");
    } else toast(result.error, "warning");
  }

  async function cheatsheetDrag(event) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const snapshot = cheatsheets;
    const oldIndex = cheatsheets.findIndex((item) => item.id === active.id);
    const newIndex = cheatsheets.findIndex((item) => item.id === over.id);
    const next = arrayMove(cheatsheets, oldIndex, newIndex);
    setCheatsheets(next);
    const result = await cheatsheetAction({
      action: "reorder",
      guideId: guide.id,
      guideSlug: guide.slug,
      orderedIds: next.map((item) => item.id),
    });
    if (!result.ok) {
      setCheatsheets(snapshot);
      toast(result.error, "warning");
    }
  }

  return (
    <div className="space-y-6">
      <Card hover={false}>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="text-text text-sm">Title
            <Input className="mt-2" value={guide.title} onChange={(event) => setGuide((current) => ({ ...current, title: event.target.value }))} />
          </label>
          <label className="text-text text-sm">Status
            <Select className="mt-2" value={guide.status} onChange={(event) => setGuide((current) => ({ ...current, status: event.target.value }))}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </Select>
          </label>
          <label className="text-text text-sm md:col-span-2">Description
            <Textarea className="mt-2" value={guide.description || ""} onChange={(event) => setGuide((current) => ({ ...current, description: event.target.value }))} />
          </label>
        </div>
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={saveGuide} disabled={saving} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-60">
            {saving ? "Saving..." : "Save guide"}
          </button>
        </div>
      </Card>

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-text text-2xl font-semibold">Sections</h2>
          <button type="button" onClick={() => setCreateOpen(true)} className="border-border bg-surface h-11 rounded-sm border px-3 text-sm">
            <Plus size={16} className="mr-1 inline" aria-hidden="true" /> Add section
          </button>
        </div>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={sectionDrag}>
          <SortableContext items={sections.map((item) => item.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-3">
              {sections.map((section) => (
                <SortableSection key={section.id} section={section} guide={guide}>
                  <Select
                    className="h-11 w-28"
                    value={section.status}
                    onChange={(event) => updateSectionStatus(section, event.target.value)}
                    aria-label={`Status for ${section.title}`}
                  >
                    <option value="draft">Draft</option>
                    <option value="published">Published</option>
                  </Select>
                  <Link href={`/admin/questions/new?section=${section.id}`} className="border-border text-text flex h-11 items-center rounded-sm border px-3 text-sm">
                    <Plus size={15} className="mr-1" aria-hidden="true" /> Question
                  </Link>
                  <button type="button" onClick={() => setDeleteSection({ id: section.id, title: section.title, count: section.questions.length })} className="text-danger flex h-11 w-11 items-center justify-center" aria-label={`Delete ${section.title}`}>
                    <Trash2 size={17} aria-hidden="true" />
                  </button>
                </SortableSection>
              ))}
            </div>
          </SortableContext>
        </DndContext>
        {sections.map((section) => (
          <div key={section.id} className="mt-3 rounded-md border border-border bg-surface p-3">
            <p className="text-muted mb-2 text-xs">{section.title} questions</p>
            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(event) => questionDrag(section.id, event)}>
              <SortableContext items={section.questions.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                {section.questions.map((question) => (
                  <SortableQuestion key={question.id} question={question} />
                ))}
              </SortableContext>
            </DndContext>
          </div>
        ))}
      </section>

      <section>
        <h2 className="font-heading text-text mb-4 text-2xl font-semibold">Cheatsheets</h2>
        <div className="mb-3 flex gap-2">
          <Input value={cheatsheetTitle} onChange={(event) => setCheatsheetTitle(event.target.value)} placeholder="Cheatsheet title" />
          <button type="button" onClick={createCheatsheet} className="border-border h-11 shrink-0 rounded-sm border px-3 text-sm">Create</button>
        </div>
        <div className="divide-border border-border divide-y rounded-md border">
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={cheatsheetDrag}>
            <SortableContext items={cheatsheets.map((item) => item.id)} strategy={verticalListSortingStrategy}>
              {cheatsheets.map((item) => (
                <SortableCheatsheet key={item.id} item={item} guide={guide} onDelete={deleteCheatsheet} />
              ))}
            </SortableContext>
          </DndContext>
        </div>
      </section>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create section">
        <Input value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Section title" />
        <div className="mt-5 flex justify-end">
          <button type="button" onClick={createSection} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm">Create</button>
        </div>
      </Modal>
      <Modal open={Boolean(deleteSection)} onClose={() => setDeleteSection(null)} title="Delete section" description={`This will also delete ${deleteSection?.count || 0} questions, their states and revisions.`}>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setDeleteSection(null)} className="border-border h-11 rounded-sm border px-4 text-sm">Cancel</button>
          <button type="button" onClick={deleteSelectedSection} className="bg-danger text-accent-contrast h-11 rounded-sm px-4 text-sm">Delete section</button>
        </div>
      </Modal>
    </div>
  );
}
