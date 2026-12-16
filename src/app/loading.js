import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-16">
      <Skeleton className="mb-5 h-3 w-28" />
      <Skeleton className="h-12 w-full max-w-xl" />
      <Skeleton className="mt-5 h-24 w-full max-w-2xl" />
    </PageContainer>
  );
}
