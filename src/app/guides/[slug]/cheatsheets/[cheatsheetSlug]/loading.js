import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-3 w-32" />
      <Skeleton className="mt-5 h-12 w-full max-w-2xl" />
      <div className="mt-8 grid gap-6 lg:grid-cols-[220px_1fr]">
        <Skeleton className="hidden h-64 lg:block" />
        <Skeleton className="h-[520px] rounded-md" />
      </div>
    </PageContainer>
  );
}
