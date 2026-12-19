import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Card from "@/components/ui/Card";
import { ProgressRing } from "@/components/ui/Feedback";
import { Story } from "@/models/Story";
import { connectDB } from "@/lib/db";
import { LEADERSHIP_PRINCIPLES } from "@/data/leadership-principles";

export default async function StoryCoveragePage() {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/stories/coverage");
  await connectDB();
  const stories = await Story.find({ user: session.user.id }).lean();
  const covered = LEADERSHIP_PRINCIPLES.filter((principle) =>
    stories.some((story) => story.principles.includes(principle.id))
  ).length;
  const uncovered = LEADERSHIP_PRINCIPLES.find((principle) =>
    !stories.some((story) => story.principles.includes(principle.id))
  );

  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Behavioral coverage" title="Story coverage" description="Use varied examples across core behavioral and leadership themes." actions={<ProgressRing value={Math.round((covered / 16) * 100)} size={76} />} />
      {uncovered ? (
        <Card className="mb-6">
          <p className="text-muted text-xs uppercase tracking-widest">Recommendation</p>
          <p className="font-heading text-text mt-2 text-lg font-semibold">Add a story for {uncovered.name}</p>
        </Card>
      ) : null}
      <div className="divide-border border-border divide-y rounded-md border">
        {LEADERSHIP_PRINCIPLES.map((principle) => {
          const matches = stories.filter((story) => story.principles.includes(principle.id));
          return (
            <Link key={principle.id} href={`/stories?principle=${principle.id}`} className="flex items-center gap-4 px-4 py-4">
              <div className="min-w-0 flex-1">
                <p className={matches.length ? "text-text font-semibold" : "text-danger font-semibold"}>{principle.name}</p>
                <p className="text-muted mt-1 text-xs">{principle.meaning}</p>
              </div>
              <span className="text-muted text-xs">{matches.length} stories</span>
            </Link>
          );
        })}
      </div>
      {stories.filter((story) => story.principles.length > 4).length ? (
        <Card className="mt-6">
          <p className="text-warning text-xs uppercase tracking-widest">Overused stories</p>
          {stories.filter((story) => story.principles.length > 4).map((story) => (
            <p key={story._id} className="text-text mt-2 text-sm">{story.title} is tagged to {story.principles.length} principles. Prepare distinct examples.</p>
          ))}
        </Card>
      ) : null}
    </PageContainer>
  );
}
