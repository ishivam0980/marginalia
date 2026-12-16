import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import QuestionEditor from "@/components/admin/QuestionEditor";
import { getAdminGuide } from "@/server/services/admin/content";
import { Guide, Section, Tag } from "@/models";
import { connectDB } from "@/lib/db";

export default async function NewQuestionPage({ searchParams }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const params = await searchParams;
  await connectDB();
  let sectionId = typeof params?.section === "string" ? params.section : null;
  let section = null;
  if (sectionId) section = await Section.findById(sectionId).lean();
  if (!section) section = await Section.findOne().sort({ order: 1 }).lean();
  if (!section) redirect("/admin/guides");
  const [guide, sections, tags] = await Promise.all([
    Guide.findById(section.guide).lean(),
    Section.find({ guide: section.guide }).sort({ order: 1 }).lean(),
    Tag.find().sort({ name: 1 }).lean(),
  ]);
  const guideData = { id: String(guide._id), slug: guide.slug, title: guide.title };
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">{guideData.title}</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">New question</h1>
      <div className="mt-7">
        <QuestionEditor
          data={null}
          sections={sections.map((item) => ({ id: String(item._id), title: item.title }))}
          tags={tags.map((item) => item.name)}
          guide={guideData}
          revisions={[]}
        />
      </div>
    </PageContainer>
  );
}
