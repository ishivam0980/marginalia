import { notFound } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import SectionReader from "@/components/reader/SectionReader";
import { Badge } from "@/components/ui/Badge";
import { getGuideBySlug } from "@/server/services/guides";
import { getSectionQuestions } from "@/server/services/questions";
import { cached, CACHE_TAGS } from "@/server/lib/cache";
import { auth } from "@/auth";
import { getSectionStates } from "@/server/services/user/states";
import { getProgress } from "@/server/services/user/progress";
import { listCheatsheets } from "@/server/services/cheatsheets";
import GuideOfflineButton from "@/components/pwa/GuideOfflineButton";

const getGuide = (slug) =>
  cached(
    async () => getGuideBySlug(slug),
    ["reader-guide-section", slug],
    [CACHE_TAGS.guide(slug)],
    3600
  )();

const getSection = (slug, sectionSlug) =>
  cached(
    async () => getSectionQuestions(slug, sectionSlug),
    ["reader-section", slug, sectionSlug],
    [CACHE_TAGS.guideQuestions(slug)],
    3600
  )();

export async function generateMetadata({ params }) {
  const { slug, sectionSlug } = await params;
  const guide = await getGuide(slug);
  const section = guide.sections.find((item) => item.slug === sectionSlug);
  if (!section) notFound();
  return {
    title: `${guide.title} — ${section.title} | Interview Guides`,
    description: `${section.title} questions and answers from ${guide.title}.`,
  };
}

export default async function GuideSectionPage({ params, searchParams }) {
  const { slug, sectionSlug } = await params;
  const search = await searchParams;
  const initialQuestionId = typeof search?.q === "string" ? search.q : null;
  const guide = await getGuide(slug);
  const sectionIndex = guide.sections.findIndex((item) => item.slug === sectionSlug);
  if (sectionIndex === -1) notFound();
  const section = guide.sections[sectionIndex];
  const reader = await getSection(slug, sectionSlug);
  const cheatsheets = await listCheatsheets(slug);
  const session = await auth();
  let initialStates = {};
  let signedIn = false;
  let guideProgress = null;
  if (session?.user?.email) {
    signedIn = true;
    const userId = session.user.id;
    if (userId) {
      [initialStates, guideProgress] = await Promise.all([
        getSectionStates(userId, section.id),
        getProgress(userId),
      ]);
    }
  }
  const guideProgressItem = guideProgress?.perGuide.find((item) => item.slug === slug);

  return (
    <div>
      <PageContainer className="pt-8 sm:pt-10">
        <PageHeader
          eyebrow={`Guide ${String(guide.number).padStart(2, "0")}`}
          title={guide.title}
          description={guide.description || "Technical interview questions and detailed answers."}
          actions={
            <>
              <Badge tone="accent">{guide.group}</Badge>
              <GuideOfflineButton
                guideSlug={guide.slug}
                sections={guide.sections.map((item) => item.slug)}
                cheatsheets={cheatsheets.map((item) => item.slug)}
              />
            </>
          }
        />
        <p className="text-muted -mt-4 mb-6 text-sm">
          {guide.sections.reduce((sum, item) => sum + (item.questionCount || 0), 0)} questions across{" "}
          {guide.sections.length} sections
        </p>
        {guideProgressItem ? (
          <div className="mb-6">
            <div className="mb-2 flex justify-between text-xs">
              <span className="text-muted">Guide progress</span>
              <span className="text-text font-semibold">{guideProgressItem.confidentPercent}% confident</span>
            </div>
            <div className="bg-surface-2 h-2 overflow-hidden rounded-full">
              <div
                className="bg-success h-full"
                style={{ width: `${guideProgressItem.confidentPercent}%` }}
              />
            </div>
          </div>
        ) : null}
      </PageContainer>
      <SectionReader
        guide={{
          slug: guide.slug,
          title: guide.title,
          number: guide.number,
        }}
        section={{
          slug: section.slug,
          title: section.title,
          id: section.id,
        }}
        sections={guide.sections}
        questions={reader.questions}
        initialQuestionId={initialQuestionId}
        prevSection={sectionIndex > 0 ? guide.sections[sectionIndex - 1] : null}
        nextSection={sectionIndex < guide.sections.length - 1 ? guide.sections[sectionIndex + 1] : null}
        signedIn={signedIn}
        initialStates={initialStates}
        cheatsheetsCount={cheatsheets.length}
      />
    </div>
  );
}
