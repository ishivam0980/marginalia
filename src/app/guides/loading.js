import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function GuidesLoading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-5 h-12 w-full max-w-lg" />
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <Skeleton key={item} className="h-44 rounded-md" />
        ))}
      </div>
    </PageContainer>
  );
}
