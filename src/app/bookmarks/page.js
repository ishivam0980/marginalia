import { auth } from "@/auth";
import { redirect } from "next/navigation";
import PageContainer from "@/components/layout/PageContainer";
import PageHeader from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/Supporting";
import BookmarkRows from "@/components/user/BookmarkRows";
import { listBookmarks } from "@/server/services/user/activity";
import { Bookmark } from "lucide-react";

export const metadata = { title: "Bookmarks", description: "Your saved interview questions." };

export default async function BookmarksPage() {
  const session = await auth();
  if (!session?.user) redirect("/signin?callbackUrl=/bookmarks");
  const groups = await listBookmarks(session.user.id);
  return (
    <PageContainer className="py-10 sm:py-14">
      <PageHeader eyebrow="Saved for later" title="Bookmarks" description="Questions you marked for another pass." />
      {groups.length ? (
        <BookmarkRows groups={groups} />
      ) : (
        <EmptyState icon={<Bookmark size={20} />} title="No bookmarks yet" description="Bookmark questions while reading to find them here." />
      )}
    </PageContainer>
  );
}
