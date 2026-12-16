import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-12 w-64" />
      <div className="mt-7 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((item) => <Skeleton key={item} className="h-32 rounded-md" />)}
      </div>
      <Skeleton className="mt-6 h-80 rounded-md" />
    </PageContainer>
  );
}
