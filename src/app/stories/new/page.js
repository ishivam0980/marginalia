import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import StoryEditor from "@/components/stories/StoryEditor";

export default async function NewStoryPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/stories/new");
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="New STAR story" title="Story editor" description="Keep the example specific, personal and measurable." />
      <StoryEditor />
    </PageContainer>
  );
}
