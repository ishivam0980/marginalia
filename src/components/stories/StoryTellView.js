"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";
import { markStoryPracticedAction } from "@/server/actions/stories";
import { useToast } from "@/components/ui/Toast";

export default function StoryTellView({ story }) {
  const [seconds, setSeconds] = useState(0);
  const [running, setRunning] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, [running]);

  async function practiced() {
    const result = await markStoryPracticedAction({ id: story.id });
    toast(result.ok ? "Practice marked." : result.error, result.ok ? "success" : "warning");
  }

  const words = `${story.situation} ${story.task} ${story.action} ${story.result}`.trim().split(/\s+/).filter(Boolean).length;
  const percent = Math.min(100, Math.round((seconds / Math.max(1, (words / 130) * 60)) * 100));
  const principles = LEADERSHIP_PRINCIPLES.filter((item) => story.principles.includes(item.id));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-accent font-mono text-xs uppercase tracking-widest">{story.context}</p>
          <h1 className="font-heading text-text mt-3 text-4xl font-semibold">{story.title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <ProgressRing value={percent} size={64} />
          <button type="button" onClick={() => setRunning((value) => !value)} className="border-border h-11 rounded-sm border px-4 text-sm">{running ? "Pause" : "Start"}</button>
          <button type="button" onClick={() => { setRunning(false); setSeconds(0); }} className="text-muted h-11 px-2 text-sm">Reset</button>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card hover={false}>
          {[
            ["Situation", story.situation],
            ["Task", story.task],
            ["Action", story.action],
            ["Result", story.result],
          ].map(([label, text]) => (
            <section key={label} className="mb-6 last:mb-0">
              <h2 className="font-heading text-text text-xl font-semibold">{label}</h2>
              <p className="text-text mt-3 text-lg leading-8">{text || "Not written yet."}</p>
            </section>
          ))}
        </Card>
        <aside className="space-y-4">
          <Card hover={false}>
            <h2 className="font-heading text-text text-lg font-semibold">Questions this story fits</h2>
            <div className="mt-3 space-y-3">
              {principles.flatMap((principle) => principle.questions.map((question) => (
                <p key={question} className="text-muted text-sm">{question}</p>
              )))}
            </div>
          </Card>
          <button type="button" onClick={practiced} className="bg-accent text-accent-contrast h-11 w-full rounded-sm text-sm">Mark practiced</button>
          <Link href={`/stories/${story.id}/edit`} className="border-border flex h-11 items-center justify-center rounded-sm border text-sm">Edit story</Link>
        </aside>
      </div>
    </div>
  );
}
