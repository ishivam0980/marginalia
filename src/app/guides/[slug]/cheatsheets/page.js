import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Supporting";
import { listCheatsheets } from "@/server/services/cheatsheets";
import { getGuideBySlug } from "@/server/services/guides";
import { cached, CACHE_TAGS } from "@/server/lib/cache";

const getGuide = (slug) => cached(
  async () => getGuideBySlug(slug),
  ["cheatsheet-guide-list", slug],
  [CACHE_TAGS.guide(slug)],
  3600
)();

const getCheatsheets = (slug) => cached(
  async () => listCheatsheets(slug),
  ["cheatsheet-list", slug],
  [CACHE_TAGS.cheatsheets(slug)],
  3600
)();

function excerpt(body) {
  return String(body || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[#*_~>|`]/g, "")
    .replace(/\[(.*?)\]\(.*?\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 180);
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const guide = await getGuide(slug);
  return {
    title: `${guide.title} Cheatsheets | Interview Guides`,
    description: `Scan cheatsheets for ${guide.title}.`,
  };
}

export default async function CheatsheetsListPage({ params }) {
  const { slug } = await params;
  let guide;
  let items;
  try {
    [guide, items] = await Promise.all([getGuide(slug), getCheatsheets(slug)]);
  } catch {
    notFound();
  }
  if (items.length === 1) {
    redirect(`/guides/${slug}/cheatsheets/${items[0].slug}`);
  }
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader
        eyebrow={`Guide ${String(guide.number).padStart(2, "0")}`}
        title={`${guide.title} Cheatsheets`}
        description="Fast-reference summaries for review and recall."
      />
      {items.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <Card key={item.slug}>
              <Link href={`/guides/${slug}/cheatsheets/${item.slug}`} className="block">
                <h2 className="font-heading text-text text-xl font-semibold">{item.title}</h2>
                {item.tags?.length ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.tags.slice(0, 4).map((tag) => (
                      <span key={tag} className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs">{tag}</span>
                    ))}
                  </div>
                ) : null}
                <p className="text-muted mt-4 line-clamp-3 text-sm leading-6">{excerpt(item.bodyMd)}</p>
                {item.updatedAt ? (
                  <p className="text-muted mt-4 text-xs">Updated {new Date(item.updatedAt).toLocaleDateString()}</p>
                ) : null}
              </Link>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          title="No cheatsheets yet"
          description="This guide does not have a published cheatsheet."
          action={<Link href={`/guides/${slug}`} className="bg-accent text-accent-contrast inline-flex h-11 items-center rounded-sm px-4 text-sm">Back to guide</Link>}
        />
      )}
    </PageContainer>
  );
}
