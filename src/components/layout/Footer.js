import Link from "next/link";
import PageContainer from "./PageContainer";

export default function Footer() {
  return (
    <footer className="border-border mt-auto border-t">
      <PageContainer className="flex min-h-20 flex-col justify-between gap-3 py-5 text-sm sm:flex-row sm:items-center">
        <Link href="/" className="font-heading text-text text-base font-semibold">
          Interview Guides
        </Link>
        <p className="text-muted">Built for deliberate interview preparation.</p>
      </PageContainer>
    </footer>
  );
}
