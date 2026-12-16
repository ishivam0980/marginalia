import Link from "next/link";
import PageContainer from "@/components/layout/PageContainer";

export default function NotFound() {
  return (
    <PageContainer className="flex min-h-[calc(100vh-9rem)] items-center py-16">
      <div className="max-w-xl">
        <p className="text-accent font-mono text-xs tracking-[0.18em] uppercase">404</p>
        <h1 className="font-heading text-text mt-4 text-5xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-muted mt-4 text-lg leading-7">
          This page may have moved, or the address may be incomplete.
        </p>
        <Link
          href="/"
          className="bg-accent text-accent-contrast mt-7 inline-flex h-11 items-center rounded-sm px-4 text-sm font-medium"
        >
          Return home
        </Link>
      </div>
    </PageContainer>
  );
}
