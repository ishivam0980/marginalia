import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { getInsights } from "@/server/services/user/insights";
import { Guide } from "@/models/Guide";
import { connectDB } from "@/lib/db";

export default async function InsightsPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/insights");
  const params = await searchParams;
  const tab = typeof params?.tab === "string" ? params.tab : "guides";
  const today = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;
  const insights = await getInsights(session.user.id, today);
  await connectDB();
  const guides = await Guide.find().sort({ number: 1 }).lean();

  const rows = tab === "sections" ? insights.weakestSections : tab === "tags" ? insights.weakestTags : insights.weakestGuides;

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Study insights" title="Weak areas" description="A simple view of where to spend the next study block." />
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
          <Link key={value} href={`/insights?tab=${value}`} className={tab === value ? "bg-accent text-accent-contrast h-10 rounded-sm px-4 py-2 text-sm" : "border-border text-text h-10 rounded-sm border px-4 py-2 text-sm"}>{label}</Link>
        ))}
      </div>

      {rows.length ? (
        <div className="divide-border border-border divide-y rounded-md border">
          {rows.map((row) => (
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
          {guides.map((guide) => {
            const row = insights.weakestGuides.find((item) => item.slug === guide.slug) || insights.strongestGuides.find((item) => item.slug === guide.slug);
            const confidence = row?.confidence || 0;
            return (
              <Link key={guide.slug} href={guide.status === "published" ? `/guides/${guide.slug}` : "/guides"} className={guide.status !== "published" ? "border-border bg-surface-2 text-muted flex min-h-20 items-center rounded-sm border p-3 text-xs opacity-60" : "border-border flex min-h-20 items-center rounded-sm border p-3 text-xs"} style={guide.status === "published" ? { backgroundColor: `color-mix(in srgb, var(--success) ${confidence}%, var(--surface))` } : undefined}>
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
    </PageContainer>
  );
}
