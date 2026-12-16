"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Search, Trash2 } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Highlight from "./Highlight";
import { Skeleton } from "@/components/ui/Feedback";
import { useTheme } from "@/components/layout/ThemeProvider";

export default function CommandPalette({ user }) {
  const router = useRouter();
  const { themes, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState({ guides: [], questions: [], cheatsheets: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [tagResults, setTagResults] = useState([]);
  const [guideScope, setGuideScope] = useState(null);
  const [guideChoices, setGuideChoices] = useState([]);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem("search-recent") || "[]");
    window.queueMicrotask(() => setRecent(Array.isArray(saved) ? saved : []));
  }, []);

  useEffect(() => {
    function openPalette() {
      setOpen(true);
      setActive(0);
    }
    function globalKey(event) {
      const typing = event.target?.closest("input, textarea, select, [contenteditable='true']");
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openPalette();
      } else if (!typing && event.key === "/") {
        event.preventDefault();
        openPalette();
      }
    }
    window.addEventListener("open-search-palette", openPalette);
    window.addEventListener("keydown", globalKey);
    return () => {
      window.removeEventListener("open-search-palette", openPalette);
      window.removeEventListener("keydown", globalKey);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      if (query.startsWith("#")) {
        const tagQuery = query.slice(1).trim();
        fetch(`/api/search/facets${tagQuery ? "" : ""}`)
          .then((response) => response.json())
          .then((body) => {
            setTagResults((body.data?.tags || []).filter((tag) =>
              tag.name.toLowerCase().includes(tagQuery.toLowerCase())
            ).slice(0, 8));
          });
        setLoading(false);
        return;
      }
      if (query.startsWith("@")) {
        const scopeQuery = query.slice(1).trim();
        if (!guideScope) {
          const searchQuery = scopeQuery.length >= 2 ? scopeQuery : "";
          if (!searchQuery) {
            setGuideChoices([]);
            setLoading(false);
            return;
          }
          fetch(`/api/search?q=${encodeURIComponent(searchQuery)}&limit=8`)
            .then((response) => response.json())
            .then((body) => setGuideChoices(body.data?.guides || []));
        } else {
          const rest = scopeQuery;
          if (rest.length >= 2) {
            const params = new URLSearchParams({ q: rest, guide: guideScope.slug, limit: "8" });
            fetch(`/api/search?${params}`)
              .then((response) => response.json())
              .then((body) => setResults({
                guides: [],
                questions: body.data?.questions || [],
                cheatsheets: body.data?.cheatsheets || [],
              }));
          }
        }
        setLoading(false);
        return;
      }
      if (!query.trim() || query.trim().length < 2) {
        abortRef.current?.abort();
        setLoading(false);
        setResults({ guides: [], questions: [], cheatsheets: [] });
        setError("");
        return;
      }
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError("");
      const params = new URLSearchParams({ q: query.trim(), limit: "8" });
      fetch(`/api/search?${params}`, { signal: controller.signal })
        .then((response) => {
          if (!response.ok) throw new Error("Search failed");
          return response.json();
        })
        .then((body) => {
          setResults({
            guides: body.data?.guides || [],
            questions: body.data?.questions || [],
            cheatsheets: body.data?.cheatsheets || [],
          });
          setLoading(false);
        })
        .catch((fetchError) => {
          if (fetchError.name !== "AbortError") {
            setError("Search is temporarily unavailable.");
            setLoading(false);
          }
        });
    }, 200);
    return () => window.clearTimeout(timer);
  }, [query, open, guideScope]);

  function rememberSearch(value) {
    const next = [value, ...recent.filter((item) => item !== value)].slice(0, 8);
    setRecent(next);
    localStorage.setItem("search-recent", JSON.stringify(next));
  }

  function removeRecent(value) {
    const next = recent.filter((item) => item !== value);
    setRecent(next);
    localStorage.setItem("search-recent", JSON.stringify(next));
  }

  function navigate(href, searchValue) {
    if (searchValue) rememberSearch(searchValue);
    setOpen(false);
    router.push(href);
  }

  const actions = [
    { label: "Home", href: "/", icon: "home" },
    { label: "Guides", href: "/guides", icon: "guides" },
    { label: "Cheatsheets", href: "/cheatsheets", icon: "cheatsheets" },
    { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
    { label: "Bookmarks", href: "/bookmarks", icon: "bookmark" },
    { label: "Notes", href: "/notes", icon: "notes" },
    { label: "Practice hub", href: "/practice", icon: "practice" },
    { label: "Flashcards", href: "/practice/flashcards", icon: "practice" },
    { label: "Quiz", href: "/practice/quiz", icon: "practice" },
    { label: "Mock interview", href: "/practice/mock", icon: "practice" },
    { label: "Open study plans", href: "/plans", icon: "plans" },
    { label: "New story", href: "/stories/new", icon: "story" },
    { label: "Story coverage", href: "/stories/coverage", icon: "story" },
    ...(user ? [{ label: "Start review", href: "/review", icon: "review" }] : []),
    ...(user?.role === "admin" ? [{ label: "Admin", href: "/admin", icon: "admin" }] : []),
    ...(!user ? [{ label: "Sign in", href: "/signin", icon: "signin" }] : []),
  ];
  const actionQuery = query.startsWith(">") ? query.slice(1).trim() : query;
  const filteredActions = actions.filter((action) =>
    action.label.toLowerCase().includes(actionQuery.toLowerCase())
  );
  const themeActions = themes.map((theme) => ({
    label: `Switch to ${theme.label}`,
    action: () => setTheme(theme.id),
  }));
  const filteredThemeActions = query.startsWith(">")
    ? themeActions.filter((item) => item.label.toLowerCase().includes(actionQuery.toLowerCase()))
    : [];

  const flatResults = [
    ...filteredActions.map((action) => ({ kind: "action", ...action })),
    ...filteredThemeActions.map((action) => ({ kind: "theme", ...action })),
    ...(query.startsWith("#")
      ? tagResults.map((tag) => ({ kind: "tag", tag }))
      : []),
    ...(query.startsWith("@") && !guideScope
      ? guideChoices.map((guide) => ({ kind: "guideChoice", guide }))
      : []),
    ...(query ? [
      ...results.guides.map((item) => ({ kind: "guide", item })),
      ...results.questions.map((item) => ({ kind: "question", item })),
      ...results.cheatsheets.map((item) => ({ kind: "cheatsheet", item })),
    ] : recent.map((item) => ({ kind: "recent", label: item }))),
  ];

  function activate(item) {
    if (item.kind === "action") navigate(item.href);
    if (item.kind === "theme") {
      item.action();
      setOpen(false);
    }
    if (item.kind === "guide" || item.kind === "question" || item.kind === "cheatsheet") {
      navigate(item.item.href, query);
    }
    if (item.kind === "recent") {
      setQuery(item.label);
    }
    if (item.kind === "tag") {
      navigate(`/search?tag=${encodeURIComponent(item.tag.name)}`, `#${item.tag.name}`);
    }
    if (item.kind === "guideChoice") {
      setGuideScope(item.guide);
      setQuery(`@${item.guide.title} `);
    }
  }

  function handleInputKey(event) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(flatResults.length - 1, value + 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(0, value - 1));
    } else if (event.key === "Enter") {
      if (flatResults[active]) activate(flatResults[active]);
      else if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`, query.trim());
    }
  }

  return (
    <Modal open={open} onClose={() => setOpen(false)} className="max-w-2xl p-0 sm:p-0">
      <div role="combobox" aria-expanded={open} aria-haspopup="listbox" aria-controls="command-results">
        <div className="border-border flex h-14 items-center gap-3 border-b px-4">
          <Search size={18} className="text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={handleInputKey}
            placeholder="Search guides, questions, cheatsheets..."
            className="text-text placeholder:text-muted h-full min-w-0 flex-1 bg-transparent text-base outline-none"
            aria-label="Search"
            aria-autocomplete="list"
          />
          <kbd className="border-border bg-surface-2 text-muted hidden rounded-sm border px-1.5 py-0.5 font-mono text-xs sm:inline">Esc</kbd>
        </div>
        <div id="command-results" role="listbox" className="max-h-[58vh] overflow-y-auto p-2">
          {!query && recent.length ? (
            <div className="mb-2">
              <p className="text-muted px-3 py-2 text-xs uppercase tracking-widest">Recent searches</p>
              {recent.map((item) => (
                <div key={item} className="hover:bg-surface-2 flex items-center rounded-sm">
                  <button type="button" onClick={() => setQuery(item)} className="text-text flex-1 px-3 py-2.5 text-left text-sm">{item}</button>
                  <button type="button" onClick={() => removeRecent(item)} className="text-muted flex h-10 w-10 items-center justify-center" aria-label={`Remove ${item}`}><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          ) : null}

          {!query ? (
            <div>
              <p className="text-muted px-3 py-2 text-xs uppercase tracking-widest">Quick actions</p>
              {filteredActions.map((item, index) => (
                <button key={item.label} type="button" role="option" aria-selected={active === index} onClick={() => navigate(item.href)} className={active === index ? "bg-surface-2 text-text flex w-full items-center rounded-sm px-3 py-3 text-left text-sm" : "text-text flex w-full items-center rounded-sm px-3 py-3 text-left text-sm"}>
                  {item.label}
                  <ArrowRight size={14} className="ml-auto text-muted" />
                </button>
              ))}
            </div>
          ) : null}

          {query.startsWith("#") ? (
            <div>
              <p className="text-muted px-3 py-2 text-xs uppercase tracking-widest">Tags</p>
              {tagResults.map((tag) => (
                <button key={tag.slug} type="button" role="option" aria-selected="false" onClick={() => navigate(`/search?tag=${encodeURIComponent(tag.name)}`, `#${tag.name}`)} className="hover:bg-surface-2 text-text flex w-full items-center rounded-sm px-3 py-3 text-left text-sm">
                  <span>{tag.name}</span>
                  <span className="text-muted ml-auto text-xs">{tag.count} uses</span>
                </button>
              ))}
            </div>
          ) : null}

          {query.startsWith("@") && !guideScope ? (
            <div>
              <p className="text-muted px-3 py-2 text-xs uppercase tracking-widest">Guides</p>
              {guideChoices.map((guide) => (
                <button key={guide.slug} type="button" role="option" aria-selected="false" onClick={() => {
                  setGuideScope(guide);
                  setQuery(`@${guide.title} `);
                }} className="hover:bg-surface-2 text-text w-full rounded-sm px-3 py-3 text-left text-sm">
                  {guide.title}
                </button>
              ))}
            </div>
          ) : null}

          {query && query.length >= 2 ? (
            <>
              {loading ? (
                <div className="space-y-2 p-2">
                  {[0, 1, 2].map((item) => <Skeleton key={item} className="h-16" />)}
                </div>
              ) : error ? (
                <div className="px-3 py-8 text-center">
                  <p className="text-danger text-sm">{error}</p>
                  <button type="button" onClick={() => setQuery(`${query} `)} className="text-accent mt-3 text-sm">Retry</button>
                </div>
              ) : (
                <>
                  {[
                    ["Guides", results.guides],
                    ["Questions", results.questions],
                    ["Cheatsheets", results.cheatsheets],
                  ].map(([label, items]) => items.length ? (
                    <div key={label} className="mb-2">
                      <p className="text-muted px-3 py-2 text-xs uppercase tracking-widest">{label}</p>
                      {items.map((item, index) => (
                        <button
                          key={item.id || item.slug}
                          type="button"
                          role="option"
                          aria-selected="false"
                          onClick={() => navigate(item.href, query)}
                          className="hover:bg-surface-2 text-text w-full rounded-sm px-3 py-3 text-left"
                        >
                          <div className="text-sm font-medium"><Highlight text={item.title} query={query} offsets={item.offsets} /></div>
                          <p className="text-muted mt-1 line-clamp-1 text-xs">{item.guide?.title}{item.section?.title ? ` · ${item.section.title}` : ""}</p>
                        </button>
                      ))}
                    </div>
                  ) : null)}
                  {!loading && !results.guides.length && !results.questions.length && !results.cheatsheets.length ? (
                    <div className="px-3 py-8 text-center">
                      <p className="text-text font-medium">No matches found</p>
                      <button type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(query)}`, query)} className="text-accent mt-3 text-sm">Search everywhere</button>
                    </div>
                  ) : null}
                </>
              )}
            </>
          ) : null}
        </div>
        {query ? (
          <button type="button" onClick={() => navigate(`/search?q=${encodeURIComponent(query)}`, query)} className="border-border text-muted flex h-12 w-full items-center justify-between border-t px-4 text-xs">
            <span>See all results</span>
            <span className="font-mono">Enter</span>
          </button>
        ) : null}
      </div>
    </Modal>
  );
}
