import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Supporting";
import { listGuides } from "@/server/services/guides";
import { listCheatsheets } from "@/server/services/cheatsheets";
import { cached, CACHE_TAGS } from "@/server/lib/cache";

const getOverview = cached(
  async () => {
    const content = await listGuides();
    const guides = content.groups.flatMap((group) => group.guides);
    const grouped = [];
    for (const guide of guides) {
      const items = await listCheatsheets(guide.slug);
      if (items.length) grouped.push({ guide, items });
    }
    return grouped;
  },
  ["cheatsheets-overview"],
  [CACHE_TAGS.guides, CACHE_TAGS.tags],
  3600
);

export const metadata = {
  title: "Cheatsheets",
  description: "Browse published cheatsheets across interview guides.",
};

export default async function CheatsheetsOverviewPage() {
  const grouped = await getOverview();
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Fast reference" title="Cheatsheets" description="Short, scan-friendly summaries for rapid recall." />
      {grouped.length ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grouped.map(({ guide, items }) => (
            <Card key={guide.slug}>
              <Link href={`/guides/${guide.slug}/cheatsheets`} className="block">
                <p className="text-muted font-mono text-xs">Guide {String(guide.number).padStart(2, "0")}</p>
                <h2 className="font-heading text-text mt-3 text-xl font-semibold">{guide.title}</h2>
                <p className="text-accent mt-4 text-sm">{items.length} {items.length === 1 ? "cheatsheet" : "cheatsheets"}</p>
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState title="No cheatsheets available" description="Published cheatsheets will appear here." />
      )}
    </PageContainer>
  );
}
