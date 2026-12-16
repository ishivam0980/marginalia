"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Search, SlidersHorizontal, X } from "lucide-react";
import Highlight from "./Highlight";
import Accordion from "@/components/ui/Accordion";
import Modal from "@/components/ui/Modal";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";

export default function SearchPageClient({
  initial,
  facets,
  groups,
  signedIn,
  userStates,
}) {
  const router = useRouter();
  const [query, setQuery] = useState(initial.q);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const tags = useMemo(() => initial.tags || [], [initial.tags]);

  const updateParams = useCallback((values) => {
    const params = new URLSearchParams();
    const all = {
      q: initial.q,
      guide: initial.guide,
      section: initial.section,
      difficulty: initial.difficulty,
      status: initial.status,
      type: initial.type,
      page: initial.page,
      tags,
      ...values,
    };
    if (all.q) params.set("q", all.q);
    if (all.guide) params.set("guide", all.guide);
    if (all.section) params.set("section", all.section);
    if (all.difficulty) params.set("difficulty", all.difficulty);
    if (signedIn && all.status) params.set("status", all.status);
    if (all.type && all.type !== "all") params.set("type", all.type);
    if (all.page && all.page !== "1") params.set("page", all.page);
    if (all.tags) all.tags.forEach((tag) => params.append("tag", tag));
    router.push(`/search${params.size ? `?${params.toString()}` : ""}`);
  }, [initial, router, signedIn, tags]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (query !== initial.q) updateParams({ q: query || undefined, page: "1" });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [query, initial.q, updateParams]);

  const activeFilters = [
    initial.guide ? ["guide", initial.guide] : null,
    initial.section ? ["section", initial.section] : null,
    initial.difficulty ? ["difficulty", initial.difficulty] : null,
    signedIn && initial.status ? ["status", initial.status] : null,
    ...tags.map((tag) => ["tag", tag]),
  ].filter(Boolean);

  function removeFilter(type, value) {
    if (type === "tag") updateParams({ tags: tags.filter((tag) => tag !== value), page: "1" });
    else updateParams({ [type]: undefined, page: "1" });
  }

  function clearFilters() {
    updateParams({
      guide: undefined,
      section: undefined,
      difficulty: undefined,
      status: undefined,
      tags: [],
      type: "all",
      page: "1",
    });
  }

  const sections = initial.guide
    ? facets.sections.filter((section) => {
        const guide = groups.flatMap((group) => group.guides).find((item) => item.slug === initial.guide);
        return guide ? String(section.guide) === String(guide.id) : true;
      })
    : facets.sections;

  const results = [
    ...(initial.type !== "cheatsheets" ? initial.results.questions.map((item) => ({ ...item, kind: "question" })) : []),
    ...(initial.type !== "questions" ? initial.results.cheatsheets.map((item) => ({ ...item, kind: "cheatsheet" })) : []),
    ...(initial.type === "all" ? initial.results.guides.map((item) => ({ ...item, kind: "guide" })) : []),
  ];

  const filterPanel = (
    <div className="space-y-5">
      <label className="text-text block text-sm">
        Guide
        <select value={initial.guide || ""} onChange={(event) => updateParams({ guide: event.target.value || undefined, section: undefined, page: "1" })} className="border-border bg-surface text-text mt-2 h-11 w-full rounded-sm border px-3">
          <option value="">All guides</option>
          {groups.map((group) => (
            <optgroup key={group.name} label={group.name}>
              {group.guides.map((guide) => <option key={guide.slug} value={guide.slug}>{guide.title}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      {initial.guide ? (
        <label className="text-text block text-sm">
          Section
          <select value={initial.section || ""} onChange={(event) => updateParams({ section: event.target.value || undefined, page: "1" })} className="border-border bg-surface text-text mt-2 h-11 w-full rounded-sm border px-3">
            <option value="">All sections</option>
            {sections.map((section) => <option key={section.slug} value={section.slug}>{section.title}</option>)}
          </select>
        </label>
      ) : null}
      <div>
        <p className="text-text mb-2 text-sm">Difficulty</p>
        <div className="flex flex-wrap gap-2">
          {["easy", "medium", "hard"].map((difficulty) => (
            <button key={difficulty} type="button" onClick={() => updateParams({ difficulty: initial.difficulty === difficulty ? undefined : difficulty, page: "1" })} className={initial.difficulty === difficulty ? "bg-accent text-accent-contrast h-10 rounded-sm px-3 text-sm capitalize" : "border-border text-text h-10 rounded-sm border px-3 text-sm capitalize"}>
              {difficulty}
            </button>
          ))}
        </div>
      </div>
      {signedIn ? (
        <div>
          <p className="text-text mb-2 text-sm">Status</p>
          <div className="flex flex-wrap gap-2">
            {[
              ["not-seen", "Not seen"],
              ["learning", "Learning"],
              ["confident", "Confident"],
              ["revisit", "Revisit"],
              ["bookmarked", "Bookmarked"],
              ["has-note", "Has note"],
            ].map(([value, label]) => (
              <button key={value} type="button" onClick={() => updateParams({ status: initial.status === value ? undefined : value, page: "1" })} className={initial.status === value ? "bg-accent text-accent-contrast h-10 rounded-sm px-3 text-xs" : "border-border text-text h-10 rounded-sm border px-3 text-xs"}>
                {label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      <div>
        <p className="text-text mb-2 text-sm">Tags</p>
        <input type="search" placeholder="Find tags" className="border-border bg-surface text-text h-11 w-full rounded-sm border px-3 text-sm" />
        <div className="mt-3 max-h-52 overflow-y-auto">
          {facets.tags.map((tag) => (
            <label key={tag.slug} className="text-text flex h-10 items-center justify-between text-sm">
              <span><input type="checkbox" checked={tags.includes(tag.name)} onChange={() => updateParams({ tags: tags.includes(tag.name) ? tags.filter((item) => item !== tag.name) : [...tags, tag.name], page: "1" })} className="accent-accent mr-2" />{tag.name}</span>
              <span className="text-muted text-xs">{tag.count}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div>
      <div className="relative">
        <Search size={18} className="text-muted absolute top-1/2 left-4 -translate-y-1/2" aria-hidden="true" />
        <input value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => {
          if (event.key === "Enter") updateParams({ q: query || undefined, page: "1" });
        }} placeholder="Search questions, answers and cheatsheets" className="border-border bg-surface text-text h-14 w-full rounded-md border pr-4 pl-11 text-base outline-none focus:ring-2 focus:ring-focus-ring" />
      </div>
      <div className="mt-5 flex items-center gap-2 overflow-x-auto">
        {["all", "questions", "cheatsheets"].map((type) => (
          <button key={type} type="button" onClick={() => updateParams({ type, page: "1" })} className={initial.type === type ? "bg-accent text-accent-contrast h-10 shrink-0 rounded-sm px-4 text-sm capitalize" : "border-border bg-surface text-text h-10 shrink-0 rounded-sm border px-4 text-sm capitalize"}>
            {type === "all" ? "All" : type}
          </button>
        ))}
        <button type="button" onClick={() => setFiltersOpen(true)} className="border-border bg-surface text-text ml-auto flex h-10 shrink-0 items-center gap-2 rounded-sm border px-3 text-sm lg:hidden">
          <SlidersHorizontal size={15} /> Filters
        </button>
      </div>

      {activeFilters.length ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {activeFilters.map(([type, value]) => (
            <button key={`${type}-${value}`} type="button" onClick={() => removeFilter(type, value)} className="border-border bg-surface-2 text-muted flex h-8 items-center gap-1 rounded-full border px-3 text-xs">
              {value} <X size={12} />
            </button>
          ))}
          <button type="button" onClick={clearFilters} className="text-accent h-8 px-2 text-xs">Clear filters</button>
        </div>
      ) : null}

      <div className="mt-7 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
        <aside className="hidden lg:block">{filterPanel}</aside>
        <section>
          <p className="text-muted mb-4 text-sm">
            {initial.total} {initial.total === 1 ? "result" : "results"}{initial.q ? ` for "${initial.q}"` : ""}
          </p>
          {results.length ? (
            <div className="space-y-3">
              {results.map((item) => {
                const state = item.kind === "question" ? userStates[item.id] : null;
                return (
                  <article key={`${item.kind}-${item.id || item.slug}`} className="border-border bg-surface rounded-md border p-5">
                    <div className="mb-2 flex items-center gap-2">
                      {state?.status ? <span className={state.status === "learning" ? "bg-warning" : state.status === "confident" ? "bg-success" : "bg-danger"} style={{ width: 8, height: 8, borderRadius: "999px" }} /> : null}
                      {state?.bookmarked ? <span className="text-accent text-xs">Bookmarked</span> : null}
                      {item.difficulty ? <span className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs capitalize">{item.difficulty}</span> : null}
                    </div>
                    <Link href={item.href} className="font-heading text-text text-xl font-semibold">
                      <Highlight text={item.title || item.question} query={initial.q} offsets={item.offsets} />
                    </Link>
                    <p className="text-muted mt-2 text-xs">{item.guide?.title}{item.section?.title ? ` · ${item.section.title}` : ""}</p>
                    <p className="text-muted mt-3 line-clamp-3 text-sm leading-6">
                      <Highlight text={item.snippet} query={initial.q} offsets={item.offsets} />
                    </p>
                    {item.tags?.length ? (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.tags.map((tag) => (
                          <button key={tag} type="button" onClick={() => updateParams({ tags: [...new Set([...tags, tag])], page: "1" })} className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs">{tag}</button>
                        ))}
                      </div>
                    ) : null}
                    {item.kind === "question" && item.answerMd ? (
                      <Accordion title="Preview answer" className="mt-4">
                        <MarkdownRenderer>{item.answerMd}</MarkdownRenderer>
                      </Accordion>
                    ) : null}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="border-border rounded-md border px-6 py-12 text-center">
              <h2 className="font-heading text-text text-xl font-semibold">No matches found</h2>
              <p className="text-muted mt-2 text-sm">Remove filters, check the spelling, or try a popular tag.</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {facets.tags.slice(0, 6).map((tag) => (
                  <button key={tag.slug} type="button" onClick={() => updateParams({ tags: [tag.name], page: "1" })} className="border-border text-muted rounded-full border px-3 py-1.5 text-xs">{tag.name}</button>
                ))}
              </div>
            </div>
          )}
          {initial.totalPages > 1 ? (
            <div className="mt-6 flex items-center justify-between">
              <button type="button" disabled={initial.page <= 1} onClick={() => updateParams({ page: String(initial.page - 1) })} className="border-border h-11 rounded-sm border px-4 text-sm disabled:opacity-40">Previous</button>
              <span className="text-muted text-xs">{initial.page} / {initial.totalPages}</span>
              <button type="button" disabled={initial.page >= initial.totalPages} onClick={() => updateParams({ page: String(initial.page + 1) })} className="border-border h-11 rounded-sm border px-4 text-sm disabled:opacity-40">Next</button>
            </div>
          ) : null}
        </section>
      </div>

      <Modal open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" className="max-h-[82vh]">
        {filterPanel}
        <button type="button" onClick={() => setFiltersOpen(false)} className="bg-accent text-accent-contrast mt-5 h-11 w-full rounded-sm text-sm">Apply</button>
      </Modal>
    </div>
  );
}
