import { Construction } from "lucide-react";
import PageContainer from "./PageContainer";
import { EmptyState } from "@/components/ui/Supporting";

export default function ComingSoon({ title, description, eyebrow = "Coming in the next phase" }) {
  return (
    <PageContainer className="py-16 sm:py-24">
      <p className="text-muted font-mono mb-4 text-xs tracking-[0.18em] uppercase">{eyebrow}</p>
      <EmptyState
        icon={<Construction size={20} aria-hidden="true" />}
        title={title}
        description={description}
      />
    </PageContainer>
  );
}
