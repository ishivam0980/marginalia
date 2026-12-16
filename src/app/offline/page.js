import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";
import Card from "@/components/ui/Card";
import OfflineSavedGuides from "@/components/pwa/OfflineSavedGuides";
import RetryButton from "@/components/pwa/RetryButton";

export const metadata = {
  title: "Offline | Interview Guides Hub",
  description: "Offline reading for saved interview guides.",
};

export default function OfflinePage() {
  return (
    <PageContainer className="flex min-h-[70vh] items-center py-12">
      <Card hover={false} className="mx-auto w-full max-w-xl text-center">
        <p className="text-accent font-mono text-xs uppercase tracking-widest">Offline</p>
        <h1 className="font-heading text-text mt-3 text-4xl font-semibold">Keep studying</h1>
        <p className="text-muted mt-3 text-sm">Saved guide pages can still open from this device.</p>
        <OfflineSavedGuides />
        <RetryButton />
        <Link href="/guides" className="border-border mt-3 flex h-11 items-center justify-center rounded-sm border text-sm">
          Browse guides
        </Link>
      </Card>
    </PageContainer>
  );
}
