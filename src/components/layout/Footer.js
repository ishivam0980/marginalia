import Link from "next/link";
import PageContainer from "./PageContainer";

export default function Footer() {
  return (
    <footer className="border-border mt-auto border-t">
      <PageContainer className="flex min-h-20 flex-col justify-between gap-4 py-6 text-sm sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <Link href="/" className="font-heading text-text text-base font-semibold">
            Marginalia
          </Link>
          <span className="text-muted">· Built for deliberate interview preparation.</span>
        </div>
        <nav aria-label="Footer navigation" className="text-muted flex flex-wrap items-center gap-x-5 gap-y-2 text-xs">
          <Link href="/guides" className="hover:text-text">Guides</Link>
          <Link href="/cheatsheets" className="hover:text-text">Cheatsheets</Link>
          <Link href="/practice" className="hover:text-text">Practice</Link>
          <Link href="/offline" className="hover:text-text">Offline library</Link>
        </nav>
      </PageContainer>
    </footer>
  );
}
