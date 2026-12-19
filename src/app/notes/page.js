import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import Tabs from "@/components/ui/Tabs";
import { EmptyState } from "@/components/ui/Supporting";
import NoteRows from "@/components/user/NoteRows";
import { listNotes } from "@/server/services/user/activity";
import { listGuides } from "@/server/services/guides";
import { StickyNote } from "lucide-react";

export const metadata = { title: "Notes", description: "Your personal interview notes." };

export default async function NotesPage({ searchParams }) {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/notes");
  const params = await searchParams;
  const guideSlug = typeof params?.guide === "string" ? params.guide : undefined;
  const [notes, content] = await Promise.all([
    listNotes(session.user.id, { guideSlug }),
    listGuides(),
  ]);
  const guides = content.groups.flatMap((group) => group.guides);

  return (
    <PageContainer className="py-6 sm:py-14">
      <PageHeader
        eyebrow="Saved library"
        title="Notes"
        description="Keep context attached to the questions you are studying."
      />
      <div className="mb-4 sm:mb-6">
        <Tabs
          value="notes"
          items={[
            { value: "bookmarks", label: "Bookmarks", href: "/bookmarks" },
            { value: "notes", label: "Notes", href: "/notes" },
          ]}
        />
      </div>
      <div className="mb-5 flex gap-2 overflow-x-auto pb-2 sm:mb-6 sm:flex-wrap sm:overflow-visible sm:pb-0">
        <Link href="/notes" className={!guideSlug ? "bg-accent text-accent-contrast shrink-0 rounded-sm px-3 py-2 text-xs sm:text-sm" : "border-border text-text shrink-0 rounded-sm border px-3 py-2 text-xs sm:text-sm"}>
          All guides
        </Link>
        {guides.map((guide) => (
          <Link key={guide.slug} href={`/notes?guide=${guide.slug}`} className={guideSlug === guide.slug ? "bg-accent text-accent-contrast shrink-0 rounded-sm px-3 py-2 text-xs sm:text-sm" : "border-border text-text shrink-0 rounded-sm border px-3 py-2 text-xs sm:text-sm"}>
            {guide.title}
          </Link>
        ))}
      </div>
      {notes.length ? (
        <NoteRows notes={notes} />
      ) : (
        <EmptyState icon={<StickyNote size={20} />} title="No notes yet" description="Open a question and add a personal note while reviewing." />
      )}
    </PageContainer>
  );
}
