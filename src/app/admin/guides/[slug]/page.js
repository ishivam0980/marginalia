import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import AdminGuideEditor from "@/components/admin/AdminGuideEditor";
import { getAdminGuide } from "@/server/services/admin/content";

export default async function AdminGuidePage({ params }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const { slug } = await params;
  const data = await getAdminGuide(slug);
  if (!data) notFound();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">Guide {String(data.guide.number).padStart(2, "0")}</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">{data.guide.title}</h1>
      <div className="mt-7">
        <AdminGuideEditor data={data} />
      </div>
    </PageContainer>
  );
}
