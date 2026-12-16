import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-12 w-64" />
      <div className="mt-8 space-y-3">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24 rounded-md" />)}
      </div>
    </PageContainer>
  );
}
