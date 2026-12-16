"use client";

import PageContainer from "@/components/layout/PageContainer";

export default function Error({ retry }) {
  return (
    <PageContainer className="flex min-h-[calc(100vh-9rem)] items-center py-16">
      <div className="border-danger bg-surface max-w-xl rounded-md border p-6">
        <p className="text-danger font-mono text-xs tracking-[0.18em] uppercase">Unexpected error</p>
        <h1 className="font-heading text-text mt-3 text-3xl font-semibold">Something went wrong</h1>
        <p className="text-muted mt-3 leading-7">The page could not be rendered. Try again in a moment.</p>
        <button
          type="button"
          onClick={retry}
          className="bg-accent text-accent-contrast mt-5 h-11 rounded-sm px-4 text-sm font-medium"
        >
          Try again
        </button>
      </div>
    </PageContainer>
  );
}
