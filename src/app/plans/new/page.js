import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import CustomPlanBuilder from "@/components/plans/CustomPlanBuilder";
import { STUDY_PLANS } from "@/data/study-plans";
import { listGuides } from "@/server/services/guides";

export default async function NewPlanPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin");
  const params = await searchParams;
  const template = typeof params?.template === "string"
    ? STUDY_PLANS.find((item) => item.id === params.template)
    : null;
  const content = await listGuides();
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Custom plan" title={template ? `Create from ${template.title}` : "New plan"} description="Build a realistic schedule from guides, review and practice." />
      <CustomPlanBuilder
        template={template}
        guides={content.groups.flatMap((group) => group.guides)}
      />
    </PageContainer>
  );
}
