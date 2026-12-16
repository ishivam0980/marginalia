import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-6 h-36 rounded-md" />
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        {[0,1,2].map((item) => <Skeleton key={item} className="h-48 rounded-md" />)}
      </div>
    </PageContainer>
  );
}
