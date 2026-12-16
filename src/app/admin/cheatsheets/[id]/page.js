import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import { Cheatsheet, Guide } from "@/models";
import { connectDB } from "@/lib/db";
import PageContainer from "@/components/layout/PageContainer";
import CheatsheetEditor from "@/components/admin/CheatsheetEditor";
import { serializeDoc } from "@/server/lib/serialize";

export default async function AdminCheatsheetPage({ params }) {
  const session = await auth();
  if (!session?.user || session.user.role !== "admin") redirect("/");
  const { id } = await params;
  await connectDB();
  const item = await Cheatsheet.findById(id).lean();
  if (!item) notFound();
  const guide = await Guide.findById(item.guide).lean();
  return (
    <PageContainer className="py-8">
      <p className="text-accent font-mono text-xs uppercase tracking-widest">{guide.title}</p>
      <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Edit cheatsheet</h1>
      <div className="mt-7">
        <CheatsheetEditor
          item={serializeDoc(item)}
          guide={{ id: String(guide._id), slug: guide.slug }}
        />
      </div>
    </PageContainer>
  );
}
