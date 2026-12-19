import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import { getProgress, getStreak } from "@/server/services/user/progress";
import { getRecentActivity } from "@/server/services/user/activity";
import { getQueueStats } from "@/server/services/user/review";
import { getPracticeStats } from "@/server/services/user/practice";
import { getActivePlanProgress, localPlanDate } from "@/server/services/user/plans";
import { getInsights } from "@/server/services/user/insights";
import { Story } from "@/models/Story";
import { Guide } from "@/models/Guide";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";
import { connectDB } from "@/lib/db";
import Tabs from "@/components/ui/Tabs";

export const metadata = {
  title: "Dashboard",
  description: "Your interview preparation progress.",
};

export default async function DashboardPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/dashboard");
  const params = await searchParams;
  const view = params?.view === "insights" ? "insights" : "overview";
  const tab = typeof params?.tab === "string" ? params.tab : "guides";
  const sort = typeof params?.sort === "string" ? params.sort : "guide";
  const today = new Date();
  const todayLocal = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const [progress, streak, recent, reviewStats, practiceStats] = await Promise.all([
    getProgress(session.user.id),
    getStreak(session.user.id, todayLocal),
    getRecentActivity(session.user.id, 10),
    getQueueStats(session.user.id, todayLocal),
    getPracticeStats(session.user.id),
  ]);
  const [planProgress, insights] = await Promise.all([
    getActivePlanProgress(session.user.id, todayLocal),
    getInsights(session.user.id, todayLocal),
  ]);
  await connectDB();
  const [stories, allGuides] = await Promise.all([
    Story.find({ user: session.user.id }).lean(),
    view === "insights" ? Guide.find().sort({ number: 1 }).lean() : Promise.resolve([]),
  ]);
  const coveredPrinciples = LEADERSHIP_PRINCIPLES.filter((principle) =>
    stories.some((story) => story.principles.includes(principle.id))
  ).length;

  const sortedGuides = [...progress.perGuide];
  if (sort === "least") sortedGuides.sort((a, b) => a.confidentPercent - b.confidentPercent);
  if (sort === "revisit") sortedGuides.sort((a, b) => b.counts.revisit - a.counts.revisit);
  if (sort === "guide") sortedGuides.sort((a, b) => a.number - b.number);

  const firstName = (session.user.name || "Reader").split(" ")[0];
  const total = progress.overall;
  const insightRows =
    tab === "sections"
      ? insights.weakestSections
      : tab === "tags"
        ? insights.weakestTags
        : insights.weakestGuides;

  return (
    <PageContainer className="py-6 sm:py-14">
      <PageHeader
        eyebrow="Study dashboard"
        title={`Good to see you, ${firstName}`}
        description="Keep a steady pace. Small sessions compound."
      />
      <div className="mb-8">
        <Tabs
          value={view}
          items={[
            { value: "overview", label: "Overview", href: "/dashboard" },
            { value: "insights", label: "Weak areas", href: "/dashboard?view=insights" },
          ]}
        />
      </div>

      {view === "insights" ? (
        <div>
          {insights.recommended.length ? (
            <section className="mb-8 grid gap-3 md:grid-cols-3">
              {insights.recommended.map((item) => (
                <Link key={item.title} href={item.href}>
                  <Card>
                    <p className="text-accent text-xs uppercase tracking-widest">{item.type}</p>
                    <h2 className="font-heading text-text mt-2 text-lg font-semibold">{item.title}</h2>
                    <p className="text-muted mt-2 text-sm">{item.reason}</p>
                  </Card>
                </Link>
              ))}
            </section>
          ) : null}

          <div className="mb-5 flex gap-2">
            {[["guides", "Guides"], ["sections", "Sections"], ["tags", "Tags"]].map(([value, label]) => (
              <Link
                key={value}
                href={`/dashboard?view=insights&tab=${value}`}
                className={tab === value ? "bg-accent text-accent-contrast h-10 rounded-sm px-4 py-2 text-sm" : "border-border text-text h-10 rounded-sm border px-4 py-2 text-sm"}
              >
                {label}
              </Link>
            ))}
          </div>

          {insightRows.length ? (
            <div className="divide-border border-border divide-y rounded-md border">
              {insightRows.map((row) => (
                <div key={row.id || row.name} className="p-4">
                  {tab === "tags" ? (
                    <Link href={`/search?tag=${encodeURIComponent(row.name)}`} className="text-text font-semibold">{row.name}</Link>
                  ) : (
                    <p className="text-text font-semibold">{row.name}</p>
                  )}
                  <p className="text-muted mt-1 text-xs">{row.enough ? `Weakness ${row.score}/100 · ${row.confidence}% confident · ${row.revisit} revisit · ${row.againRate}% again-rate` : "Not enough data"}</p>
                  <div className="bg-surface-2 mt-3 h-2 overflow-hidden rounded-full"><div className="bg-danger h-full" style={{ width: `${row.score || 0}%` }} /></div>
                </div>
              ))}
            </div>
          ) : (
            <Card className="text-center">
              <h2 className="font-heading text-text text-xl font-semibold">Insights need a little study data</h2>
              <p className="text-muted mt-2 text-sm">Mark questions, review cards and complete practice sessions to reveal weak areas.</p>
            </Card>
          )}

          <section className="mt-8">
            <h2 className="font-heading text-text mb-4 text-xl font-semibold">Coverage heatmap</h2>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {allGuides.map((guide) => {
                const row = insights.weakestGuides.find((item) => item.slug === guide.slug) || insights.strongestGuides.find((item) => item.slug === guide.slug);
                const confidence = row?.confidence || 0;
                return (
                  <Link
                    key={guide.slug}
                    href={guide.status === "published" ? `/guides/${guide.slug}` : "/guides"}
                    className={guide.status !== "published" ? "border-border bg-surface-2 text-muted flex min-h-20 items-center rounded-sm border p-3 text-xs opacity-60" : "border-border flex min-h-20 items-center rounded-sm border p-3 text-xs"}
                    style={guide.status === "published" ? { backgroundColor: `color-mix(in srgb, var(--success) ${confidence}%, var(--surface))` } : undefined}
                  >
                    {guide.number}. {guide.title}
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="mt-8 grid gap-4 md:grid-cols-2">
            <Card>
              <h2 className="font-heading text-text text-lg font-semibold">Strongest guides</h2>
              <div className="mt-3 space-y-2">
                {insights.strongestGuides.slice(0, 5).map((item) => <Link key={item.slug} href={`/guides/${item.slug}`} className="text-text block text-sm">{item.name} · {item.confidence}%</Link>)}
              </div>
            </Card>
            <Card>
              <h2 className="font-heading text-text text-lg font-semibold">Untouched guides</h2>
              <div className="mt-3 space-y-2">
                {insights.untouched.slice(0, 5).map((item) => <Link key={item.slug} href={`/guides/${item.slug}`} className="text-text block text-sm">{item.name}</Link>)}
              </div>
            </Card>
          </section>
        </div>
      ) : (
        <>

      {total.touched === 0 ? (
        <Card className="mb-6">
          <h2 className="font-heading text-text text-2xl font-semibold">Start your first session</h2>
          <p className="text-muted mt-2 text-sm">Choose a guide and mark a few answers as you learn.</p>
          <Link href="/guides" className="bg-accent text-accent-contrast mt-5 inline-flex h-11 items-center rounded-sm px-4 text-sm font-medium">
            Start reading
          </Link>
        </Card>
      ) : null}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <Card className="flex min-h-0 flex-col justify-between gap-2 p-3.5 sm:flex-row sm:items-center sm:p-5 lg:min-h-44">
          <div>
            <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Confident</p>
            <p className="font-heading text-text mt-1.5 text-2xl font-semibold sm:mt-2">{total.confident}</p>
            <p className="text-muted mt-0.5 text-xs">of {total.total}</p>
          </div>
          <ProgressRing value={total.confidentPercent} size={56} />
        </Card>
        <Card className="min-h-0 p-3.5 sm:min-h-44 sm:p-5">
          <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Streak</p>
          <p className="font-heading text-text mt-2 text-3xl font-semibold sm:mt-4 sm:text-5xl">{streak.current}</p>
          <p className="text-muted mt-1 text-xs sm:mt-2 sm:text-sm">{streak.current === 1 ? "day" : "days"}</p>
          <p className="text-muted mt-1.5 text-xs sm:mt-3">Longest: {streak.longest} {streak.longest === 1 ? "day" : "days"}</p>
        </Card>
        <Card className="min-h-0 p-3.5 sm:min-h-44 sm:p-5">
          <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Status counts</p>
          <div className="mt-3 space-y-1.5 text-xs sm:mt-5 sm:space-y-3 sm:text-sm">
            <div className="flex justify-between"><span className="text-muted">Learning</span><strong>{total.learning}</strong></div>
            <div className="flex justify-between"><span className="text-muted">Confident</span><strong>{total.confident}</strong></div>
            <div className="flex justify-between"><span className="text-muted">Revisit</span><strong>{total.revisit}</strong></div>
          </div>
        </Card>
        <Link href="/review">
          <Card className="h-full min-h-0 p-3.5 sm:min-h-44 sm:p-5">
            <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Revision</p>
            <div className="mt-2 flex items-end justify-between sm:mt-3">
              <div>
                <p className="font-heading text-text text-3xl font-semibold sm:text-4xl">{reviewStats.overdue + reviewStats.dueToday}</p>
                <p className="text-muted mt-0.5 text-xs">due today</p>
              </div>
              <ProgressRing value={reviewStats.goalProgress} size={48} />
            </div>
            <p className="text-accent mt-2 text-xs font-medium sm:mt-3 sm:text-sm">Review now · {total.revisit} revisit</p>
          </Card>
        </Link>
      </section>

      <section className="mt-6">
        <Link href="/practice">
          <Card className="flex min-h-32 items-center justify-between">
            <div>
              <p className="text-muted text-xs uppercase tracking-widest">Practice</p>
              <p className="font-heading text-text mt-2 text-2xl font-semibold">{practiceStats.totalSessions} sessions</p>
            </div>
            <div className="text-right">
              <p className="text-accent text-sm font-semibold">Open practice</p>
              {practiceStats.recent[0] ? <p className="text-muted mt-2 text-xs">Latest: {practiceStats.recent[0].score}%</p> : null}
            </div>
          </Card>
        </Link>
      </section>

      <section className="mt-6">
        <Card>
          <h2 className="font-heading text-text mb-5 text-xl font-semibold">30-day activity</h2>
          <div className="grid grid-cols-[repeat(15,minmax(8px,1fr))] gap-1.5 sm:grid-cols-[repeat(30,minmax(8px,1fr))]">
            {streak.last30.map((day) => {
              const level = day.count === 0 ? 0 : day.count < 3 ? 1 : day.count < 6 ? 2 : 3;
              return (
                <span
                  key={day.date}
                  title={`${day.date}: ${day.count} changes`}
                  className={
                    level === 0
                      ? "bg-surface-2"
                      : level === 1
                        ? "bg-warning/60"
                        : level === 2
                          ? "bg-warning"
                          : "bg-accent"
                  }
                  style={{ aspectRatio: "1" }}
                />
              );
            })}
          </div>
        </Card>
      </section>

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Link href={planProgress ? `/plans/${planProgress.id}` : "/plans"}>
          <Card className="min-h-36">
            <p className="text-muted text-xs uppercase tracking-widest">Today&apos;s plan</p>
            {planProgress ? (
              <>
                <p className="font-heading text-text mt-3 text-lg font-semibold">{planProgress.title}</p>
                <p className="text-muted mt-2 text-xs">{planProgress.today?.items.filter((item) => item.complete).length || 0}/{planProgress.today?.items.length || 0} items complete</p>
              </>
            ) : (
              <p className="text-text mt-3 text-sm">Start a study plan</p>
            )}
          </Card>
        </Link>
        <Link href="/dashboard?view=insights">
          <Card className="min-h-36">
            <p className="text-muted text-xs uppercase tracking-widest">Insights</p>
            {insights.weakestGuides.slice(0, 3).map((item) => (
              <p key={item.slug} className="text-text mt-2 text-sm">{item.name}</p>
            ))}
            {!insights.weakestGuides.length ? <p className="text-muted mt-3 text-sm">Study to reveal weak areas</p> : null}
          </Card>
        </Link>
        <Link href="/stories">
          <Card className="min-h-36">
            <p className="text-muted text-xs uppercase tracking-widest">Stories</p>
            <p className="font-heading text-text mt-3 text-3xl font-semibold">{stories.length}</p>
            <p className="text-muted mt-1 text-xs">{coveredPrinciples} of 16 principles covered</p>
          </Card>
        </Link>
      </section>

      <section className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
        <Card>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-heading text-text text-xl font-semibold">Guide progress</h2>
            <div className="flex gap-1 text-xs">
              {[["guide", "Guide"], ["least", "Least progress"], ["revisit", "Most revisit"]].map(([value, label]) => (
                <Link key={value} href={`/dashboard?sort=${value}`} className={sort === value ? "bg-accent text-accent-contrast rounded-sm px-2 py-1.5" : "text-muted rounded-sm px-2 py-1.5"}>
                  {label}
                </Link>
              ))}
            </div>
          </div>
          <div className="space-y-5">
            {sortedGuides.map((guide) => (
              <div key={guide.slug}>
                <div className="mb-2 flex items-center justify-between gap-3">
                  <Link href={`/guides/${guide.slug}`} className="text-text text-sm font-semibold">
                    {guide.number}. {guide.title}
                  </Link>
                  <span className="text-muted text-xs">{guide.touchedPercent}% touched</span>
                </div>
                <div className="bg-surface-2 flex h-2 overflow-hidden rounded-full">
                  <span className="bg-success" style={{ width: `${(guide.counts.confident / guide.total) * 100}%` }} />
                  <span className="bg-warning" style={{ width: `${(guide.counts.learning / guide.total) * 100}%` }} />
                  <span className="bg-danger" style={{ width: `${(guide.counts.revisit / guide.total) * 100}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="font-heading text-text mb-5 text-xl font-semibold">Recent activity</h2>
          {recent.length ? (
            <div className="divide-border divide-y">
              {recent.map((item) => (
                <Link key={item.id} href={`/guides/${item.guide.slug}/${item.section.slug}?q=${item.id}`} className="flex items-start gap-3 py-3">
                  <span className={item.status === "learning" ? "bg-warning" : item.status === "confident" ? "bg-success" : "bg-danger"} style={{ width: 8, height: 8, borderRadius: "999px", marginTop: 7 }} />
                  <div className="min-w-0">
                    <p className="text-text line-clamp-2 text-sm">{item.question}</p>
                    <p className="text-muted mt-1 text-xs">{item.status} · {item.guide.title}</p>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-muted text-sm">No status changes yet.</p>
          )}
        </Card>
      </section>
        </>
      )}
    </PageContainer>
  );
}
