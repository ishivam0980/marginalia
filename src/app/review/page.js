import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import ReviewPageClient from "@/components/review/ReviewPageClient";
import {
  backfillReviewCards,
  getQueue,
  getQueueStats,
  getReviewHistory,
} from "@/server/services/user/review";
import { connectDB } from "@/lib/db";
import { ReviewCard } from "@/models/ReviewCard";
import { Question } from "@/models/Question";
import { Guide } from "@/models/Guide";
import { Section } from "@/models/Section";
import { listGuides } from "@/server/services/guides";

export const metadata = {
  title: "Review",
  description: "Your daily spaced repetition queue.",
};

export default async function ReviewPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/review");
  const params = await searchParams;
  const tab = typeof params?.tab === "string" ? params.tab : "queue";
  const guideSlug = typeof params?.guide === "string" ? params.guide : undefined;
  const today = `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`;

  await backfillReviewCards(session.user.id);
  const [stats, queue, history, content] = await Promise.all([
    getQueueStats(session.user.id, today),
    getQueue(session.user.id, { today, guideSlug, limit: 50 }),
    getReviewHistory(session.user.id, 30),
    listGuides(),
  ]);

  await connectDB();
  const suspendedCards = await ReviewCard.find({
    user: session.user.id,
    suspended: true,
  }).lean();
  const [questionDocs, guideDocs, sectionDocs] = await Promise.all([
    Question.find({ _id: { $in: suspendedCards.map((card) => card.question) } }).lean(),
    Guide.find({ _id: { $in: suspendedCards.map((card) => card.guide) } }).lean(),
    Section.find({ _id: { $in: suspendedCards.map((card) => card.section) } }).lean(),
  ]);
  const questionMap = new Map(questionDocs.map((item) => [String(item._id), item]));
  const guideMap = new Map(guideDocs.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sectionDocs.map((item) => [String(item._id), item]));
  const suspended = suspendedCards.map((card) => ({
    questionId: String(card.question),
    question: questionMap.get(String(card.question))?.question || "Question",
    guide: guideMap.get(String(card.guide))?.title || "",
    section: sectionMap.get(String(card.section))?.title || "",
  }));

  return (
    <PageContainer className="py-6 sm:py-14">
      <PageHeader
        eyebrow="Spaced repetition"
        title="Daily review"
        description="Return at the right time, remember longer."
      />
      <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        <Card className="flex min-h-0 items-center justify-between p-3.5 sm:min-h-32 sm:p-5">
          <div>
            <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Due</p>
            <p className="font-heading text-text mt-1.5 text-3xl font-semibold sm:mt-2 sm:text-4xl">{stats.overdue + stats.dueToday}</p>
          </div>
        </Card>
        <Card className="min-h-0 p-3.5 sm:min-h-32 sm:p-5">
          <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Up next</p>
          <p className="font-heading text-text mt-1.5 text-3xl font-semibold sm:mt-3 sm:text-2xl">{stats.dueTomorrow}</p>
          <p className="text-muted mt-0.5 text-xs">due tomorrow</p>
        </Card>
        <Card className="col-span-2 flex min-h-0 items-center justify-between p-3.5 sm:col-span-1 sm:min-h-32 sm:p-5">
          <div>
            <p className="text-muted text-[11px] uppercase tracking-widest sm:text-xs">Daily goal</p>
            <p className="font-heading text-text mt-1.5 text-2xl font-semibold sm:mt-2">{stats.reviewedToday}/{stats.dailyGoal}</p>
          </div>
          <ProgressRing value={stats.goalProgress} size={56} />
        </Card>
      </section>
      <ReviewPageClient
        tab={tab}
        guideSlug={guideSlug}
        guides={content.groups.flatMap((group) => group.guides)}
        cards={queue}
        stats={stats}
        history={history}
        suspended={suspended}
      />
    </PageContainer>
  );
}
