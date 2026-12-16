import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import StoryTellView from "@/components/stories/StoryTellView";
import { Story } from "@/models/Story";
import { connectDB } from "@/lib/db";

export default async function StoryPage({ params }) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const { id } = await params;
  await connectDB();
  const story = await Story.findOne({ _id: id, user: session.user.id }).lean();
  if (!story) notFound();
  return (
    <PageContainer className="py-10 sm:py-14">
      <StoryTellView story={{ ...story, id: String(story._id) }} />
    </PageContainer>
  );
}
