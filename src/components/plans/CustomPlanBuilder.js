"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import { Input, Select } from "@/components/ui/Fields";
import { useToast } from "@/components/ui/Toast";
import { createCustomPlanAction } from "@/server/actions/plans";

export default function CustomPlanBuilder({ template, guides }) {
  const router = useRouter();
  const { toast } = useToast();
  const [title, setTitle] = useState(template?.title || "My study plan");
  const [startDate, setStartDate] = useState(`${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`);
  const [days, setDays] = useState(template?.days.map((day) => ({ title: day.title, items: day.items })) || [{ title: "Day 1", items: [] }]);

  function duplicateDay(index) {
    setDays((current) => {
      const next = [...current];
      next.splice(index + 1, 0, { title: `${current[index].title} copy`, items: current[index].items.map((item) => ({ ...item })) });
      return next;
    });
  }

  function addItem(index) {
    setDays((current) => current.map((day, dayIndex) => dayIndex === index
      ? { ...day, items: [...day.items, { type: "read", guideSlug: guides[0]?.slug || null, count: 10, mode: "quiz" }] }
      : day));
  }

  async function save() {
    const result = await createCustomPlanAction({ title, startDate, days });
    if (result.ok) router.push(`/plans/${result.data.id}`);
    else toast(result.error, "warning");
  }

  return (
    <Card hover={false}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="text-text text-sm">Plan name
          <Input className="mt-2" value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="text-text text-sm">Start date
          <Input type="date" className="mt-2" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
        </label>
      </div>
      <div className="mt-6 space-y-4">
        {days.map((day, dayIndex) => (
          <div key={dayIndex} className="border-border rounded-md border p-4">
            <div className="flex items-center gap-2">
              <Input value={day.title} onChange={(event) => setDays((current) => current.map((item, index) => index === dayIndex ? { ...item, title: event.target.value } : item))} />
              <button type="button" onClick={() => duplicateDay(dayIndex)} className="border-border h-11 shrink-0 rounded-sm border px-3 text-xs">Duplicate</button>
              <button type="button" onClick={() => setDays((current) => current.filter((_, index) => index !== dayIndex))} className="text-danger h-11 px-2 text-xs">Delete</button>
            </div>
            <div className="mt-3 space-y-2">
              {day.items.map((item, itemIndex) => (
                <div key={itemIndex} className="grid gap-2 sm:grid-cols-4">
                  <Select value={item.type} onChange={(event) => setDays((current) => current.map((dayItem, index) => index === dayIndex ? { ...dayItem, items: dayItem.items.map((entry, entryIndex) => entryIndex === itemIndex ? { ...entry, type: event.target.value } : entry) } : dayItem))}>
                    <option value="read">Read</option>
                    <option value="review">Review</option>
                    <option value="practice">Practice</option>
                    <option value="cheatsheet">Cheatsheet</option>
                  </Select>
                  {item.type !== "review" ? (
                    <Select value={item.guideSlug || ""} onChange={(event) => setDays((current) => current.map((dayItem, index) => index === dayIndex ? { ...dayItem, items: dayItem.items.map((entry, entryIndex) => entryIndex === itemIndex ? { ...entry, guideSlug: event.target.value } : entry) } : dayItem))}>
                      {guides.map((guide) => <option key={guide.slug} value={guide.slug}>{guide.title}</option>)}
                    </Select>
                  ) : null}
                  {item.type === "practice" ? (
                    <Select value={item.mode || "quiz"} onChange={(event) => setDays((current) => current.map((dayItem, index) => index === dayIndex ? { ...dayItem, items: dayItem.items.map((entry, entryIndex) => entryIndex === itemIndex ? { ...entry, mode: event.target.value } : entry) } : dayItem))}>
                      <option value="flashcards">Flashcards</option>
                      <option value="quiz">Quiz</option>
                      <option value="mock">Mock</option>
                    </Select>
                  ) : null}
                  <Input type="number" value={item.count || 10} onChange={(event) => setDays((current) => current.map((dayItem, index) => index === dayIndex ? { ...dayItem, items: dayItem.items.map((entry, entryIndex) => entryIndex === itemIndex ? { ...entry, count: Number(event.target.value) } : entry) } : dayItem))} />
                </div>
              ))}
              <button type="button" onClick={() => addItem(dayIndex)} className="border-border h-10 rounded-sm border px-3 text-xs">Add item</button>
            </div>
          </div>
        ))}
      </div>
      <div className="mt-5 flex justify-between">
        <button type="button" onClick={() => setDays((current) => [...current, { title: `Day ${current.length + 1}`, items: [] }])} className="border-border h-11 rounded-sm border px-4 text-sm">Add day</button>
        <button type="button" onClick={save} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm">Save plan</button>
      </div>
    </Card>
  );
}
