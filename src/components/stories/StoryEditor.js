"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import { Input, Textarea, Select } from "@/components/ui/Fields";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";
import { saveStoryAction } from "@/server/actions/stories";
import { useToast } from "@/components/ui/Toast";

export default function StoryEditor({ story }) {
  const router = useRouter();
  const { toast } = useToast();
  const [form, setForm] = useState({
    title: story?.title || "",
    context: story?.context || "project",
    principles: story?.principles || [],
    situation: story?.situation || "",
    task: story?.task || "",
    action: story?.action || "",
    result: story?.result || "",
    metrics: story?.metrics || "",
    myRole: story?.myRole || "",
    lessons: story?.lessons || "",
    tags: story?.tags || [],
    strength: story?.strength || 3,
  });
  const [tagText, setTagText] = useState("");
  const storageKey = `story-draft-${story?.id || "new"}`;

  useEffect(() => {
    const saved = localStorage.getItem(storageKey);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        window.queueMicrotask(() => setForm(parsed));
      } catch {}
    }
  }, [storageKey]);

  useEffect(() => {
    const timer = window.setTimeout(() => localStorage.setItem(storageKey, JSON.stringify(form)), 700);
    return () => window.clearTimeout(timer);
  }, [form, storageKey]);

  useEffect(() => {
    function guard(event) {
      event.preventDefault();
      event.returnValue = "";
    }
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, []);

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function save() {
    const result = await saveStoryAction({ id: story?.id, ...form });
    if (result.ok) {
      localStorage.removeItem(storageKey);
      toast("Story saved.", "success");
      router.push(`/stories/${result.data.id}`);
    } else toast(result.error, "warning");
  }

  function countWords(value) {
    return value.trim() ? value.trim().split(/\s+/).length : 0;
  }

  const usesI = /\bI\b/i.test(form.action);
  const hasMetric = /\d|percent|%|faster|reduced|increased|saved/i.test(`${form.result} ${form.metrics}`);
  const allWords = countWords(`${form.situation} ${form.task} ${form.action} ${form.result}`);

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
      <div className="space-y-5">
        <Card hover={false}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-text text-sm">Title
              <Input className="mt-2" value={form.title} onChange={(event) => update("title", event.target.value)} />
            </label>
            <label className="text-text text-sm">Context
              <Select className="mt-2" value={form.context} onChange={(event) => update("context", event.target.value)}>
                <option value="project">Project</option>
                <option value="internship">Internship</option>
                <option value="college">College</option>
                <option value="other">Other</option>
              </Select>
            </label>
          </div>
        </Card>
        {[
          ["situation", "Situation", "Set the scene and describe the challenge."],
          ["task", "Task", "Explain your responsibility or goal."],
          ["action", "Action", "Describe the specific steps you personally took."],
          ["result", "Result", "Share the outcome and measurable impact."],
        ].map(([field, label, helper]) => (
          <Card key={field} hover={false}>
            <label className="text-text block text-sm font-semibold">
              {label}
              <p className="text-muted mt-1 font-normal">{helper}</p>
              <Textarea className="mt-3" value={form[field]} onChange={(event) => update(field, event.target.value)} />
              <span className="text-muted mt-2 block text-xs">{countWords(form[field])} words</span>
            </label>
          </Card>
        ))}
        <Card hover={false}>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-text text-sm">My role
              <Input className="mt-2" value={form.myRole} onChange={(event) => update("myRole", event.target.value)} />
            </label>
            <label className="text-text text-sm">Metrics
              <Input className="mt-2" value={form.metrics} onChange={(event) => update("metrics", event.target.value)} placeholder="Reduced load time by 40%" />
            </label>
            <label className="text-text text-sm sm:col-span-2">Lessons
              <Textarea className="mt-2" value={form.lessons} onChange={(event) => update("lessons", event.target.value)} />
            </label>
          </div>
          <div className="mt-4">
            <p className="text-text text-sm">Tags</p>
            <div className="mt-2 flex gap-2">
              <Input value={tagText} onChange={(event) => setTagText(event.target.value)} placeholder="Add tag" />
              <button type="button" onClick={() => {
                if (tagText.trim()) update("tags", [...new Set([...form.tags, tagText.trim()])]);
                setTagText("");
              }} className="border-border h-11 rounded-sm border px-3 text-sm">Add</button>
            </div>
          </div>
        </Card>
      </div>

      <aside className="space-y-4">
        <Card hover={false}>
          <h2 className="font-heading text-text text-lg font-semibold">Principles</h2>
          <div className="mt-3 max-h-[360px] space-y-2 overflow-y-auto">
            {LEADERSHIP_PRINCIPLES.map((item) => (
              <label key={item.id} className="text-text flex items-start gap-2 text-sm">
                <input type="checkbox" checked={form.principles.includes(item.id)} onChange={() => update("principles", form.principles.includes(item.id) ? form.principles.filter((id) => id !== item.id) : [...form.principles, item.id])} className="accent-accent mt-1" />
                <span><strong>{item.name}</strong><span className="text-muted block text-xs">{item.meaning}</span></span>
              </label>
            ))}
          </div>
        </Card>
        <Card hover={false}>
          <h2 className="font-heading text-text text-lg font-semibold">Story check</h2>
          <div className="mt-3 space-y-2 text-sm">
            <p className={usesI ? "text-success" : "text-muted"}>{usesI ? "✓" : "○"} Action uses “I”</p>
            <p className={hasMetric ? "text-success" : "text-muted"}>{hasMetric ? "✓" : "○"} Result has a number or measurable outcome</p>
            <p className={allWords / 130 <= 2 ? "text-success" : "text-muted"}>{allWords / 130 <= 2 ? "✓" : "○"} Estimated speaking time is under 2 minutes</p>
          </div>
          <label className="text-muted mt-4 block text-xs">Strength
            <Select className="mt-2" value={form.strength} onChange={(event) => update("strength", Number(event.target.value))}>
              {[1,2,3,4,5].map((value) => <option key={value} value={value}>{value} / 5</option>)}
            </Select>
          </label>
          <button type="button" onClick={save} className="bg-accent text-accent-contrast mt-4 h-11 w-full rounded-sm text-sm">Save story</button>
        </Card>
      </aside>
    </div>
  );
}
