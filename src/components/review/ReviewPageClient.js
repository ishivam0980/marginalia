"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Card from "@/components/ui/Card";
import Tabs from "@/components/ui/Tabs";
import { Select, Input } from "@/components/ui/Fields";
import ReviewSession from "./ReviewSession";
import { useToast } from "@/components/ui/Toast";
import { setDailyGoalAction, suspendCardAction } from "@/server/actions/review";

export default function ReviewPageClient({
  tab,
  guideSlug,
  guides,
  cards,
  stats,
  history,
  suspended,
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState(tab);
  const [sessionOpen, setSessionOpen] = useState(false);
  const [goal, setGoal] = useState(stats.dailyGoal);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  function changeTab(value) {
    setActiveTab(value);
    router.push(`/review?tab=${value}${guideSlug ? `&guide=${guideSlug}` : ""}`);
  }

  async function saveGoal() {
    setSaving(true);
    const result = await setDailyGoalAction({ goal });
    setSaving(false);
    toast(result.ok ? "Daily goal saved." : result.error, result.ok ? "success" : "warning");
  }

  async function unsuspend(questionId) {
    const result = await suspendCardAction({ questionId, suspended: false });
    if (result.ok) router.refresh();
    else toast(result.error, "warning");
  }

  return (
    <div>
      <Tabs
        value={activeTab}
        items={[
          { value: "queue", label: "Queue" },
          { value: "history", label: "History" },
          { value: "settings", label: "Settings" },
        ]}
        onChange={changeTab}
      />
      {activeTab === "queue" ? (
        <div className="mt-6">
          <Card>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-muted text-sm">
                Guide
                <Select
                  className="mt-2 w-full sm:w-72"
                  value={guideSlug || ""}
                  onChange={(event) => {
                    const value = event.target.value;
                    router.push(`/review?tab=queue${value ? `&guide=${value}` : ""}`);
                  }}
                >
                  <option value="">All guides</option>
                  {guides.map((guide) => <option key={guide.slug} value={guide.slug}>{guide.title}</option>)}
                </Select>
              </label>
              <button type="button" onClick={() => setSessionOpen(true)} disabled={!cards.length} className="bg-accent text-accent-contrast mt-6 h-11 rounded-sm px-5 text-sm disabled:opacity-50">
                Start review
              </button>
            </div>
          </Card>

          <section className="mt-6">
            <h2 className="font-heading text-text mb-4 text-xl font-semibold">Next 7 days</h2>
            <div className="border-border bg-surface grid grid-cols-7 gap-2 rounded-md border p-4">
              {stats.next7.map((day) => {
                const max = Math.max(1, ...stats.next7.map((item) => item.count));
                return (
                  <div key={day.date} className="flex h-32 flex-col items-center justify-end">
                    <div className="bg-accent w-full max-w-8 rounded-t-sm" style={{ height: `${Math.max(6, (day.count / max) * 100)}%`, opacity: day.count ? 1 : 0.2 }} />
                    <span className="text-muted mt-2 text-[10px]">{day.date.slice(5)}</span>
                  </div>
                );
              })}
            </div>
          </section>
          {sessionOpen ? (
            <ReviewSession
              cards={cards}
              guideSlug={guideSlug}
              onExit={() => {
                setSessionOpen(false);
                router.refresh();
              }}
            />
          ) : null}
        </div>
      ) : null}

      {activeTab === "history" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-[1fr_280px]">
          <Card>
            <h2 className="font-heading text-text text-xl font-semibold">30-day activity</h2>
            <div className="mt-5 grid grid-cols-[repeat(15,minmax(8px,1fr))] gap-1.5 sm:grid-cols-[repeat(30,minmax(8px,1fr))]">
              {history.last30.map((day) => {
                const level = day.count === 0 ? 0 : day.count < 3 ? 1 : day.count < 6 ? 2 : 3;
                return (
                  <span
                    key={day.date}
                    title={`${day.date}: ${day.count} reviews`}
                    className={level === 0 ? "bg-surface-2" : level === 1 ? "bg-warning/60" : level === 2 ? "bg-warning" : "bg-accent"}
                    style={{ aspectRatio: "1" }}
                  />
                );
              })}
            </div>
            <div className="mt-6 divide-border divide-y">
              {history.recent.map((item) => (
                <a
                  key={item.id}
                  href={`/search?q=${encodeURIComponent(item.question)}`}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <span className="text-text line-clamp-1 text-sm">{item.question}</span>
                  <span className="text-muted shrink-0 text-xs">{item.rating} · {item.date}</span>
                </a>
              ))}
            </div>
          </Card>
          <Card>
            <p className="text-muted text-xs uppercase tracking-widest">Retention</p>
            <p className="font-heading text-text mt-4 text-3xl font-semibold">{history.retention7}%</p>
            <p className="text-muted mt-1 text-xs">last 7 days</p>
            <p className="font-heading text-text mt-6 text-3xl font-semibold">{history.retention30}%</p>
            <p className="text-muted mt-1 text-xs">last 30 days</p>
            <p className="text-muted mt-6 text-xs">{history.totalReviews} total reviews</p>
          </Card>
        </div>
      ) : null}

      {activeTab === "settings" ? (
        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <Card>
            <h2 className="font-heading text-text text-xl font-semibold">Daily goal</h2>
            <label className="text-muted mt-4 block text-sm">
              Cards per day
              <Input
                type="number"
                min="1"
                max="100"
                value={goal}
                onChange={(event) => setGoal(Math.max(1, Math.min(100, Number(event.target.value) || 1)))}
                className="mt-2"
              />
            </label>
            <button type="button" onClick={saveGoal} disabled={saving} className="bg-accent text-accent-contrast mt-4 h-11 rounded-sm px-4 text-sm disabled:opacity-60">
              {saving ? "Saving..." : "Save goal"}
            </button>
          </Card>
          <Card>
            <h2 className="font-heading text-text text-xl font-semibold">Suspended cards</h2>
            {suspended.length ? (
              <div className="mt-4 divide-border divide-y">
                {suspended.map((item) => (
                  <div key={item.questionId} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-text line-clamp-2 text-sm">{item.question}</p>
                      <p className="text-muted mt-1 text-xs">{item.guide} · {item.section}</p>
                    </div>
                    <button type="button" onClick={() => unsuspend(item.questionId)} className="text-accent h-10 px-2 text-sm">Unsuspend</button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted mt-4 text-sm">No suspended cards.</p>
            )}
          </Card>
        </div>
      ) : null}
    </div>
  );
}
