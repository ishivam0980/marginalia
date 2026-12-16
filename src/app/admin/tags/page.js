import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import AdminTags from "@/components/admin/AdminTags";
import { listAdminTags } from "@/server/services/admin/support";

export default async function AdminTagsPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const tags = await listAdminTags();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">Taxonomy</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Tags</h1>
      <div className="mt-7">
        <AdminTags tags={tags} />
      </div>
    </PageContainer>
  );
}
