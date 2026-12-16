import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import { getAdminGuides } from "@/server/services/admin/content";

export default async function AdminGuidesPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const guides = await getAdminGuides();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">Registry</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Guides</h1>
      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {guides.map((guide) => (
          <Link key={guide.slug} href={`/admin/guides/${guide.slug}`}>
            <Card>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-muted font-mono text-xs">Guide {String(guide.number).padStart(2, "0")}</p>
                  <h2 className="font-heading text-text mt-2 text-lg font-semibold">{guide.title}</h2>
                </div>
                <span className={(guide.status === "published" ? "bg-success text-accent-contrast " : "border-border bg-surface-2 text-muted ") + "rounded-full border px-2 py-1 text-xs"}>
                  {guide.status}
                </span>
              </div>
              <p className="text-muted mt-4 text-xs">{guide.sectionCount} sections · {guide.questionCount} questions</p>
            </Card>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
