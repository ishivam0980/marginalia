import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import ContinueCard from "@/components/reader/ContinueCard";
import GuideCard from "@/components/reader/GuideCard";
import { listGuides } from "@/server/services/guides";
import { listCheatsheets } from "@/server/services/cheatsheets";
import { cached, CACHE_TAGS } from "@/server/lib/cache";

const getCachedGuides = cached(
  async () => listGuides(),
  ["reader-home-guides"],
  [CACHE_TAGS.guides],
  3600
);

export default async function Home() {
  const { groups, comingSoon } = await getCachedGuides();
  const liveGuides = groups.flatMap((group) => group.guides);
  const totalQuestions = liveGuides.reduce((sum, guide) => sum + (guide.questionCount || 0), 0);
  const totalSections = liveGuides.reduce((sum, guide) => sum + (guide.sectionCount || 0), 0);
  let totalCheatsheets = 0;
  for (const guide of liveGuides) {
    totalCheatsheets += (await listCheatsheets(guide.slug)).length;
  }

  return (
    <PageContainer className="py-16 sm:py-20">
      <section className="grid items-end gap-10 lg:grid-cols-[1fr_0.45fr]">
        <div>
          <p className="text-accent font-mono mb-5 text-xs tracking-[0.2em] uppercase">
            Marginalia
          </p>
          <h1 className="font-heading text-text max-w-4xl text-5xl leading-[0.95] font-semibold tracking-tight sm:text-6xl lg:text-[clamp(4rem,7vw,6rem)]">
            Study the craft.
            <br />
            Own the answer.
          </h1>
        </div>
        <div className="border-border border-l pl-6 lg:pl-8">
          <p className="text-muted max-w-md text-lg leading-8">
            A focused collection of technical and behavioral guides for thoughtful interview practice.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              href="/guides"
              className="bg-accent text-accent-contrast border-accent inline-flex h-12 items-center rounded-sm border px-5 text-base font-medium"
            >
              Start reading
            </Link>
            <Link
              href="/guides"
              className="border-border bg-surface text-text hover:bg-surface-2 inline-flex h-12 items-center rounded-sm border px-5 text-base font-medium"
            >
              Browse all guides
            </Link>
          </div>
        </div>
      </section>
      <ContinueCard />

      <div className="border-border mt-12 grid grid-cols-2 border-y py-5 sm:grid-cols-4 sm:py-6">
        <div className="border-border border-r px-3 pb-4 sm:px-5 sm:pb-0">
          <p className="font-heading text-text text-3xl font-semibold">{liveGuides.length}</p>
          <p className="text-muted mt-1 text-xs sm:text-sm">Live guides</p>
        </div>
        <div className="border-border px-3 pb-4 sm:border-r sm:px-5 sm:pb-0">
          <p className="font-heading text-text text-3xl font-semibold">{totalQuestions}</p>
          <p className="text-muted mt-1 text-xs sm:text-sm">Questions</p>
        </div>
        <div className="border-border border-t border-r px-3 pt-4 sm:border-t-0 sm:px-5 sm:pt-0">
          <p className="font-heading text-text text-3xl font-semibold">{totalSections}</p>
          <p className="text-muted mt-1 text-xs sm:text-sm">Sections</p>
        </div>
        <div className="border-border border-t px-3 pt-4 sm:border-t-0 sm:px-5 sm:pt-0">
          <p className="font-heading text-text text-3xl font-semibold">{totalCheatsheets}</p>
          <p className="text-muted mt-1 text-xs sm:text-sm">Cheatsheets</p>
        </div>
      </div>

      <section className="mt-14">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <p className="text-accent font-mono text-xs tracking-[0.18em] uppercase">Browse by subject</p>
            <h2 className="font-heading text-text mt-2 text-3xl font-semibold sm:text-4xl">Guide library</h2>
          </div>
          <Link href="/guides" className="text-muted hover:text-text hidden text-sm sm:block">View all</Link>
        </div>
        <div className="grid min-w-0 gap-4 md:grid-cols-2">
          {groups.map((group) => (
            <div key={group.name} className="min-w-0">
              <div className="border-border bg-surface-2/35 h-full rounded-md border p-4 sm:p-5">
                <h3 className="font-heading text-text mb-4 text-lg font-semibold">{group.name}</h3>
                <div className="grid min-w-0 gap-3 lg:grid-cols-2">
                  {group.guides.map((guide) => (
                    <GuideCard key={guide.slug} guide={guide} compact />
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        {comingSoon.length ? (
          <div className="mt-5">
            <p className="text-muted mb-3 text-xs uppercase tracking-widest">Coming soon</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {comingSoon.map((guide) => (
                <GuideCard key={guide.slug} guide={{ ...guide, status: "draft", questionCount: 0, sectionCount: 0 }} compact />
              ))}
            </div>
          </div>
        ) : null}
      </section>
    </PageContainer>
  );
}
