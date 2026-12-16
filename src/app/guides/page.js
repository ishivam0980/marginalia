import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import GuideCard from "@/components/reader/GuideCard";
import { listGuides } from "@/server/services/guides";
import { cached, CACHE_TAGS } from "@/server/lib/cache";

const getCachedGuides = cached(
  async () => listGuides(),
  ["reader-guides-list"],
  [CACHE_TAGS.guides],
  3600
);

export const metadata = {
  title: "Guides",
  description: "Browse the full interview guide library.",
};

export default async function GuidesPage() {
  const { groups, comingSoon } = await getCachedGuides();

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader
        eyebrow="Interview library"
        title="Guides"
        description="Move from fundamentals to advanced practice across the full interview track."
      />
      <div className="space-y-12">
        {groups.map((group) => (
          <section key={group.name}>
            <h2 className="font-heading text-text mb-5 text-2xl font-semibold">{group.name}</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.guides.map((guide) => (
                <GuideCard key={guide.slug} guide={guide} />
              ))}
            </div>
          </section>
        ))}
        {comingSoon.length ? (
          <section>
            <h2 className="font-heading text-text mb-5 text-2xl font-semibold">Coming soon</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {comingSoon.map((guide) => (
                <GuideCard
                  key={guide.slug}
                  guide={{ ...guide, status: "draft", questionCount: 0, sectionCount: 0 }}
                />
              ))}
            </div>
          </section>
        ) : null}
      </div>
    </PageContainer>
  );
}
