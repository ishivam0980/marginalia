"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Columns2, Printer, Link as LinkIcon } from "lucide-react";
import Link from "next/link";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import Modal from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import PageContainer from "@/components/layout/PageContainer";
import Tabs from "@/components/ui/Tabs";

function slugFromHeading(element) {
  return element.id || "";
}

export default function CheatsheetReader({
  guide,
  cheatsheet,
  cheatsheets,
  previous,
  next,
  sections = [],
}) {
  const router = useRouter();
  const [density, setDensity] = useState("comfortable");
  const [columns, setColumns] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [activeId, setActiveId] = useState("");
  const [copied, setCopied] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [headings, setHeadings] = useState([]);

  useEffect(() => {
    const savedDensity = localStorage.getItem("cheatsheet-density");
    window.queueMicrotask(() => {
      if (savedDensity === "compact") setDensity("compact");
      setColumns(localStorage.getItem("cheatsheet-columns") === "true");
    });
  }, []);

  useEffect(() => {
    document.title = `${guide.title} - ${cheatsheet.title}`;
  }, [guide.title, cheatsheet.title]);

  useEffect(() => {
    const elements = [...document.querySelectorAll(".cheatsheet-content h2[id], .cheatsheet-content h3[id]")];
    const nextHeadings = elements.map((element) => ({
      id: slugFromHeading(element),
      text: element.textContent || "",
      level: element.tagName.toLowerCase(),
    }));
    window.queueMicrotask(() => setHeadings(nextHeadings));
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-100px 0px -70% 0px", threshold: [0, 1] }
    );
    elements.forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, [cheatsheet.bodyMd]);

  useEffect(() => {
    function handleKey(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "t") {
        event.preventDefault();
        setTocOpen((value) => !value);
      } else if (event.key === "p") {
        event.preventDefault();
        window.print();
      } else if (event.key === "[") {
        if (previous) router.push(`/guides/${guide.slug}/cheatsheets/${previous.slug}`);
      } else if (event.key === "]") {
        if (next) router.push(`/guides/${guide.slug}/cheatsheets/${next.slug}`);
      } else if (event.key === "?") {
        setShortcutsOpen(true);
      }
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [guide.slug, previous, next, router]);

  useEffect(() => {
    function handleAnchor(event) {
      const anchor = event.target.closest?.("a.heading-anchor");
      if (!anchor) return;
      event.preventDefault();
      const url = new URL(window.location.href);
      url.hash = anchor.closest("[id]")?.id || "";
      navigator.clipboard.writeText(url.toString());
    }
    document.addEventListener("click", handleAnchor);
    return () => document.removeEventListener("click", handleAnchor);
  }, []);

  function setCheatsheetDensity(value) {
    setDensity(value);
    localStorage.setItem("cheatsheet-density", value);
  }

  function toggleColumns() {
    setColumns((value) => {
      const next = !value;
      localStorage.setItem("cheatsheet-columns", String(next));
      return next;
    });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }


  const updated = cheatsheet.updatedAt
    ? new Date(cheatsheet.updatedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      })
    : "";

  return (
    <div className="cheatsheet-page">
      <div className="bg-bg lg:sticky lg:top-16 lg:z-30">
        {sections.length ? (
          <div className="border-border border-b">
            <PageContainer>
              <Tabs
                items={[
                  ...sections.map((item) => ({
                    value: item.slug,
                    href: `/guides/${guide.slug}/${item.slug}`,
                    label: `${item.title} · ${item.questionCount}`,
                  })),
                  {
                    value: "cheatsheets",
                    href: `/guides/${guide.slug}/cheatsheets`,
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <Columns2 size={14} aria-hidden="true" />
                        Cheatsheets
                      </span>
                    ),
                  },
                ]}
                value="cheatsheets"
              />
            </PageContainer>
          </div>
        ) : null}
        <div className="border-border cheatsheet-toolbar border-b">
          <div className="mx-auto flex min-h-14 max-w-[1200px] items-center gap-2 px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="text-muted hidden min-w-0 flex-1 items-center gap-2 text-xs sm:flex">
              <Link href="/guides" className="hover:text-text">Guides</Link>
              <ChevronRight size={12} aria-hidden="true" />
              <Link href={`/guides/${guide.slug}`} className="hover:text-text truncate">{guide.title}</Link>
              <ChevronRight size={12} aria-hidden="true" />
              <span className="text-text truncate">Cheatsheets</span>
            </nav>
            {headings.length ? (
              <button type="button" onClick={() => setTocOpen((value) => !value)} className="border-border text-text flex h-10 items-center gap-1 rounded-sm border px-3 text-xs lg:hidden">
                On this page <ChevronDown size={14} className={tocOpen ? "rotate-180" : ""} />
              </button>
            ) : null}
            <select value={density} onChange={(event) => setCheatsheetDensity(event.target.value)} className="border-border bg-surface text-text h-10 rounded-sm border px-2 text-xs" aria-label="Text density">
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
            <button type="button" onClick={toggleColumns} className={cn("hidden h-10 items-center gap-1 rounded-sm border px-3 text-xs md:flex", columns ? "border-accent bg-accent text-accent-contrast" : "border-border bg-surface text-text")} aria-pressed={columns}>
              <Columns2 size={15} aria-hidden="true" /> Columns
            </button>
            <button type="button" onClick={copyLink} className="border-border text-muted hover:text-text flex h-10 w-10 items-center justify-center rounded-sm border" aria-label={copied ? "Link copied" : "Copy link"}>
              {copied ? <Check size={15} className="text-success" aria-hidden="true" /> : <LinkIcon size={15} aria-hidden="true" />}
            </button>
            <button type="button" onClick={() => window.print()} className="border-border text-text hidden h-10 items-center gap-1.5 rounded-sm border px-3 text-xs md:flex">
              <Printer size={15} aria-hidden="true" /> <span>Print</span>
            </button>
            <button type="button" onClick={() => setShortcutsOpen(true)} className="border-border text-muted hidden h-10 w-10 items-center justify-center rounded-sm border md:flex" aria-label="Cheatsheet shortcuts">?</button>
          </div>
        </div>
      </div>

      {tocOpen && headings.length ? (
        <div className="border-border cheatsheet-mobile-toc bg-surface border-b px-4 py-3 lg:hidden">
          {headings.map((heading) => (
            <a key={heading.id} href={`#${heading.id}`} onClick={() => setTocOpen(false)} className={cn("text-muted block py-2 text-sm", heading.level === "h3" && "pl-4", activeId === heading.id && "text-accent")}>
              {heading.text}
            </a>
          ))}
        </div>
      ) : null}

      <div className={cn("mx-auto grid max-w-[1200px] gap-6 px-4 py-5 sm:gap-8 sm:px-6 sm:py-10 lg:px-8", headings.length > 0 && "lg:grid-cols-[220px_minmax(0,1fr)]")}>
        {headings.length > 0 ? (
          <aside className="cheatsheet-toc hidden lg:block">
            <div className="border-border sticky top-44 rounded-md border p-4">
              <p className="text-muted mb-3 text-xs uppercase tracking-widest">On this page</p>
              <nav className="max-h-[calc(100vh-13rem)] overflow-y-auto">
                {headings.map((heading) => (
                  <a
                    key={heading.id}
                    href={`#${heading.id}`}
                    className={cn(
                      "text-muted border-l-border block border-l py-1.5 pr-2 text-sm transition-colors",
                      heading.level === "h3" ? "pl-5" : "pl-3",
                      activeId === heading.id && "text-accent border-l-accent"
                    )}
                  >
                    {heading.text}
                  </a>
                ))}
              </nav>
            </div>
          </aside>
        ) : null}

        <article className="min-w-0">
          <header className="cheatsheet-print-header border-border mb-5 border-b pb-5 sm:mb-8 sm:pb-7">
            <p className="cheatsheet-print-guide text-accent hidden">{guide.title}</p>
            <div className="text-muted mb-2 flex flex-wrap items-center gap-2 text-xs sm:mb-3">
              <Link href={`/guides/${guide.slug}`} className="hover:text-text">{guide.title}</Link>
              <span>/</span>
              <span>Cheatsheets</span>
            </div>
            <h1 className="font-heading text-text text-2xl leading-tight font-semibold tracking-tight sm:text-5xl">{cheatsheet.title}</h1>
            {cheatsheet.tags?.length ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {cheatsheet.tags.map((tag) => (
                  <span key={tag} className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs">{tag}</span>
                ))}
              </div>
            ) : null}
            {updated ? <p className="text-muted mt-3 text-xs">Updated {updated}</p> : null}
          </header>

          <div
            className={cn(
              "cheatsheet-content",
              density === "compact" ? "cheatsheet-compact" : "",
              columns ? "cheatsheet-columns" : ""
            )}
          >
            <MarkdownRenderer>{cheatsheet.bodyMd || ""}</MarkdownRenderer>
          </div>

          <nav aria-label="Cheatsheet navigation" className="mt-12 grid gap-3 sm:grid-cols-2">
            {previous ? (
              <Link href={`/guides/${guide.slug}/cheatsheets/${previous.slug}`} className="border-border bg-surface flex min-h-20 items-center gap-3 rounded-md border p-4">
                <ChevronLeft size={18} className="text-muted" />
                <span><span className="text-muted block text-xs">Previous</span><span className="text-text block text-sm font-semibold">{previous.title}</span></span>
              </Link>
            ) : <span />}
            {next ? (
              <Link href={`/guides/${guide.slug}/cheatsheets/${next.slug}`} className="border-border bg-surface flex min-h-20 items-center justify-end gap-3 rounded-md border p-4 text-right">
                <span><span className="text-muted block text-xs">Next</span><span className="text-text block text-sm font-semibold">{next.title}</span></span>
                <ChevronRight size={18} className="text-muted" />
              </Link>
            ) : null}
            <Link href={`/guides/${guide.slug}`} className="border-border text-text col-span-full flex h-11 items-center justify-center rounded-sm border text-sm sm:col-span-2">
              Back to guide
            </Link>
          </nav>
        </article>
      </div>

      <Modal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} title="Cheatsheet shortcuts">
        <dl className="divide-border border-border divide-y rounded-sm border">
          {[["t", "Toggle table of contents"], ["p", "Print"], ["[", "Previous cheatsheet"], ["]", "Next cheatsheet"], ["?", "Open shortcuts"]].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between px-4 py-3 text-sm">
              <dt className="text-muted">{label}</dt>
              <dd className="border-border bg-surface-2 rounded-sm border px-2 py-1 font-mono text-xs">{key}</dd>
            </div>
          ))}
        </dl>
      </Modal>
    </div>
  );
}
