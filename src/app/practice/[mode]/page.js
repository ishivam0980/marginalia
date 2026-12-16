import { notFound } from "next/navigation";
import { auth } from "@/auth";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import PracticeSetup from "@/components/practice/PracticeSetup";
import PracticeRunner from "@/components/practice/PracticeRunner";
import { listGuides } from "@/server/services/guides";
import { buildPracticeSet } from "@/server/services/user/practice";

export async function generateMetadata({ params }) {
  const { mode } = await params;
  const title = mode === "mock" ? "Mock Interview" : mode === "quiz" ? "Quiz" : "Flashcards";
  return { title: `${title} Practice | Interview Guides` };
}

export default async function PracticeModePage({ params, searchParams }) {
  const { mode } = await params;
  if (!["flashcards", "quiz", "mock"].includes(mode)) notFound();
  const sp = await searchParams;
  const session = await auth();
  const signedIn = Boolean(session?.user?.id);
  const guide = typeof sp?.guide === "string" ? sp.guide : "";
  const source = typeof sp?.source === "string" ? sp.source : "all";
  const count = Math.min(50, Math.max(1, Number(sp?.count) || 10));
  const difficulty = typeof sp?.difficulty === "string" ? sp.difficulty : undefined;
  const guideSlugs = guide ? [guide] : [];
  const sectionSlugs = typeof sp?.section === "string" ? [sp.section] : [];
  const result = await buildPracticeSet(signedIn ? session.user.id : null, {
    guideSlugs,
    sectionSlugs,
    difficulty,
    count,
    source,
    shuffle: sp?.shuffle !== "0",
    outputOnly: sp?.outputOnly === "1",
  });
  const content = await listGuides();
  const title = mode === "mock" ? "Mock Interview" : mode === "quiz" ? "Quiz" : "Flashcards";
  const initial = {
    guide,
    source,
    count,
    shuffle: sp?.shuffle || "1",
    outputOnly: sp?.outputOnly || "0",
    applyStatus: sp?.applyStatus || "1",
    requeue: sp?.requeue || "1",
  };

  if (sp?.start === "1") {
    return (
      <PracticeRunner
        mode={mode}
        questions={result.questions}
        scope={{
          guideSlugs,
          sectionSlugs,
          difficulty: difficulty || null,
          source,
          count,
        }}
        signedIn={signedIn}
        applyToStatus={signedIn && sp?.applyStatus !== "0"}
        options={{
          requeue: sp?.requeue !== "0",
          countdown: sp?.countdown,
          minutes: sp?.minutes,
        }}
      />
    );
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Practice setup" title={title} description="Choose a scope, then start a focused session." />
      <PracticeSetup
        mode={mode}
        signedIn={signedIn}
        guides={content.groups.flatMap((group) => group.guides)}
        sections={[]}
        initial={initial}
        matched={result.questions.length}
      />
    </PageContainer>
  );
}
