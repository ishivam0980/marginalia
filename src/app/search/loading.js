import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-12 w-full" />
      <div className="mt-7 grid gap-6 lg:grid-cols-[240px_1fr]">
        <Skeleton className="hidden h-96 lg:block" />
        <div className="space-y-3">
          {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-36 rounded-md" />)}
        </div>
      </div>
    </PageContainer>
  );
}
