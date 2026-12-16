import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import QuestionEditor from "@/components/admin/QuestionEditor";
import { getQuestionEditor } from "@/server/services/admin/content";

export default async function QuestionEditorPage({ params }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const { id } = await params;
  const data = await getQuestionEditor(id);
  if (!data) notFound();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">{data.guide.title}</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Edit question</h1>
      <div className="mt-7">
        <QuestionEditor
          data={data}
          sections={data.sections}
          tags={data.tags}
          guide={data.guide}
          revisions={data.revisions}
        />
      </div>
    </PageContainer>
  );
}
