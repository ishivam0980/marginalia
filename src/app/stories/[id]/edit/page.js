import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import StoryEditor from "@/components/stories/StoryEditor";
import { Story } from "@/models/Story";
import { connectDB } from "@/lib/db";

export default async function EditStoryPage({ params }) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const { id } = await params;
  await connectDB();
  const story = await Story.findOne({ _id: id, user: session.user.id }).lean();
  if (!story) notFound();
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Edit STAR story" title="Story editor" description="Refine the story, evidence and principle tags." />
      <StoryEditor story={{ ...story, id: String(story._id) }} />
    </PageContainer>
  );
}
