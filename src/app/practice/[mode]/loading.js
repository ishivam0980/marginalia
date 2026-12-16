import PageContainer from "@/components/layout/PageContainer";
import { Skeleton } from "@/components/ui/Feedback";

export default function Loading() {
  return (
    <PageContainer className="py-12">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="mt-6 h-80 rounded-md" />
    </PageContainer>
  );
}
