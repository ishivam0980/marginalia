import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function GuideLoading() {
  return (
    <PageContainer className="py-10">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-4 h-12 w-full max-w-2xl" />
      <Skeleton className="mt-5 h-11 w-full" />
      <div className="mt-6 space-y-4">
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-28 rounded-md" />
        ))}
      </div>
    </PageContainer>
  );
}
