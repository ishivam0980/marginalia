import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import ImportExport from "@/components/admin/ImportExport";
import { getAdminGuides } from "@/server/services/admin/content";

export default async function ImportExportPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const guides = await getAdminGuides();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">Data tools</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Import / Export</h1>
      <ImportExport guides={guides} />
    </PageContainer>
  );
}
