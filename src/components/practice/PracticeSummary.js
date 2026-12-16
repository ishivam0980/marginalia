"use client";

import Link from "next/link";
import { ProgressRing } from "@/components/ui/Feedback";
import Card from "@/components/ui/Card";

export default function PracticeSummary({ summary, mode, missed = [], missedHref }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Card hover={false}>
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-accent font-mono text-xs uppercase tracking-widest">Session complete</p>
            <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Practice summary</h1>
          </div>
          <ProgressRing value={summary.score} size={82} />
        </div>
        <div className="mt-7 grid grid-cols-3 gap-3">
          <div className="border-border rounded-md border p-4"><p className="text-muted text-xs">Got</p><p className="font-heading text-text mt-2 text-3xl font-semibold">{summary.totals.got}</p></div>
          <div className="border-border rounded-md border p-4"><p className="text-muted text-xs">Partial</p><p className="font-heading text-text mt-2 text-3xl font-semibold">{summary.totals.partial}</p></div>
          <div className="border-border rounded-md border p-4"><p className="text-muted text-xs">Missed</p><p className="font-heading text-text mt-2 text-3xl font-semibold">{summary.totals.missed}</p></div>
        </div>
        <p className="text-muted mt-5 text-sm">{summary.durationSec} seconds · {mode}</p>
        {missed.length ? (
          <div className="mt-6">
            <h2 className="font-heading text-text text-lg font-semibold">Missed questions</h2>
            <div className="divide-border mt-3 divide-y">
              {missed.map((item) => (
                <Link key={item.id} href={`/guides/${item.guide?.slug}/${item.section?.slug}?q=${item.id}`} className="text-text block py-3 text-sm">{item.question}</Link>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-7 flex flex-wrap gap-3">
          <Link href="/practice" className="border-border h-11 rounded-sm border px-4 py-2.5 text-sm">Back to hub</Link>
          {missed.length ? <Link href={missedHref || `/practice/${mode}`} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 py-2.5 text-sm">Practice missed</Link> : null}
          <button type="button" onClick={() => window.location.reload()} className="border-border h-11 rounded-sm border px-4 text-sm">Practice again</button>
        </div>
      </Card>
    </div>
  );
}
