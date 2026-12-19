import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import { getAdminOverview } from "@/server/services/admin/content";

function plainPreview(text = "") {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[#*_~>\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export default async function AdminOverviewPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const overview = await getAdminOverview();
  const cards = [
    ["Guides", overview.counts.guides, "/admin/guides"],
    ["Sections", overview.counts.sections, "/admin/guides"],
    ["Questions", overview.counts.questions, "/admin/guides"],
    ["Draft guides", overview.counts.drafts, "/admin/guides"],
  ];
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">Admin overview</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Content command</h1>
      <div className="mt-7 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(([label, value, href]) => (
          <Link key={label} href={href}>
            <Card className="min-h-28">
              <p className="text-muted text-xs uppercase tracking-widest">{label}</p>
              <p className="font-heading text-text mt-4 text-4xl font-semibold">{value}</p>
            </Card>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-heading text-text text-xl font-semibold">Draft questions</h2>
          <div className="mt-4 divide-border divide-y">
            {overview.draftQuestions.length ? overview.draftQuestions.map((item) => (
              <Link key={item.id} href={`/admin/questions/${item.id}`} className="text-text block py-3 text-sm line-clamp-2">{plainPreview(item.question)}</Link>
            )) : <p className="text-muted text-sm">No draft questions.</p>}
          </div>
        </Card>
        <Card>
          <h2 className="font-heading text-text text-xl font-semibold">Recently edited</h2>
          <div className="mt-4 divide-border divide-y">
            {overview.recent.length ? overview.recent.map((item) => (
              <Link key={item.id} href={`/admin/questions/${item.id}`} className="text-text block py-3 text-sm line-clamp-2">{plainPreview(item.question)}</Link>
            )) : <p className="text-muted text-sm">No recent edits.</p>}
          </div>
        </Card>
      </div>
    </PageContainer>
  );
}
