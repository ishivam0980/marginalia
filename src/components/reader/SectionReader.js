"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CircleHelp, FileText, ListFilter } from "lucide-react";
import Link from "next/link";
import Modal from "@/components/ui/Modal";
import QuestionCard from "./QuestionCard";
import Tabs from "@/components/ui/Tabs";
import PageContainer from "@/components/layout/PageContainer";
import { cn } from "@/lib/utils";

export default function SectionReader({
  guide,
  section,
  sections,
  questions,
  initialQuestionId,
  prevSection,
  nextSection,
  initialStates = {},
  signedIn = false,
  cheatsheetsCount = 0,
}) {
  const router = useRouter();
  const [allOpen, setAllOpen] = useState(null);
  const [overrides, setOverrides] = useState({});
  const [difficulty, setDifficulty] = useState("all");
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [states, setStates] = useState(initialStates);
  const [statusFilter, setStatusFilter] = useState("all");
  const cardRefs = useRef([]);
  const difficulties = useMemo(
    () => [...new Set(questions.map((q) => q.difficulty).filter(Boolean))],
    [questions]
  );

  useEffect(() => {
    localStorage.setItem(
      "interview-guides:last-visited",
      JSON.stringify({
        guideSlug: guide.slug,
        guideTitle: guide.title,
        sectionSlug: section.slug,
        sectionTitle: section.title,
        time: Date.now(),
      })
    );
  }, [guide, section]);

  useEffect(() => {
    function handleKey(event) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "j" || event.key === "k") {
        event.preventDefault();
        const cards = cardRefs.current.filter(Boolean);
        if (!cards.length) return;
        const active = cards.indexOf(document.activeElement);
        const next = event.key === "j"
          ? Math.min(cards.length - 1, active + 1)
          : Math.max(0, active <= 0 ? 0 : active - 1);
        cards[next]?.focus();
      } else if (event.key === "a") {
        event.preventDefault();
        setAllOpen((value) => (value === true ? false : true));
        setOverrides({});
      } else if (event.key === "[") {
        if (prevSection) router.push(`/guides/${guide.slug}/${prevSection.slug}`);
      } else if (event.key === "]") {
        if (nextSection) router.push(`/guides/${guide.slug}/${nextSection.slug}`);
      } else if (event.key === "?") {
        event.preventDefault();
        setShortcutsOpen(true);
      }
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [guide.slug, prevSection, nextSection, router]);

  let visibleQuestions = difficulty === "all"
    ? questions
    : questions.filter((question) => question.difficulty === difficulty);
  if (signedIn && statusFilter !== "all") {
    visibleQuestions = visibleQuestions.filter((question) => {
      const state = states[question.id] || { status: null, bookmarked: false, hasNote: false };
      if (statusFilter === "not-seen") return !state.status;
      if (statusFilter === "bookmarked") return state.bookmarked;
      if (statusFilter === "has-note") return state.hasNote;
      return state.status === statusFilter;
    });
  }

  function changeState(questionId, next) {
    setStates((current) => ({
      ...current,
      [questionId]: next,
    }));
  }

  function effectiveOpen(question) {
    if (Object.prototype.hasOwnProperty.call(overrides, question.id)) {
      return overrides[question.id];
    }
    return allOpen === null ? false : allOpen;
  }

  function toggleQuestion(question) {
    setOverrides((current) => ({
      ...current,
      [question.id]: !effectiveOpen(question),
    }));
  }

  const activeTab = section.slug;

  return (
    <div>
      <div className="border-border bg-bg border-b md:sticky md:top-16 md:z-30">
        <PageContainer>
          <Tabs
            activeValue={activeTab}
            items={[
              ...sections.map((item) => ({
              value: item.slug,
              href: `/guides/${guide.slug}/${item.slug}`,
              label: `${item.title} · ${
                signedIn
                  ? `${Object.values(states).filter((state) => state.status === "confident").length}/${item.questionCount}`
                  : item.questionCount
              }`,
              })),
              ...(cheatsheetsCount > 0
                ? [{
                    value: "cheatsheets",
                    href: `/guides/${guide.slug}/cheatsheets`,
                    label: (
                      <span className="inline-flex items-center gap-1.5">
                        <FileText size={14} aria-hidden="true" />
                        Cheatsheets
                      </span>
                    ),
                  }]
                : []),
            ]}
            defaultValue={activeTab}
            value={activeTab}
            onChange={(value) => router.push(`/guides/${guide.slug}/${value}`)}
          />
        </PageContainer>
      </div>

      <PageContainer className="py-5 sm:py-10">
        <div className="border-border mb-5 flex flex-wrap items-center gap-2 border-b pb-4 sm:mb-6 sm:pb-5">
          <button
            type="button"
            onClick={() => {
              setAllOpen((value) => (value === true ? false : true));
              setOverrides({});
            }}
            className="border-border bg-surface text-text hover:bg-surface-2 h-10 rounded-sm border px-3 text-xs font-medium sm:h-11 sm:px-4 sm:text-sm"
          >
            {allOpen === true ? "Hide all" : "Show all"}
          </button>
          <details className="relative">
            <summary className="border-border bg-surface text-text flex h-10 cursor-pointer items-center rounded-sm border px-3 text-xs sm:h-11">Practice</summary>
            <div className="bg-surface border-border absolute left-0 z-20 mt-1 min-w-36 rounded-sm border p-1 shadow">
              {["flashcards", "quiz", "mock"].map((mode) => (
                <Link key={mode} href={`/practice/${mode}?start=1&count=10&guide=${guide.slug}${section?.slug ? `&section=${section.slug}` : ""}`} className="hover:bg-surface-2 text-text block rounded-sm px-3 py-2 text-xs capitalize">{mode === "mock" ? "Mock interview" : mode}</Link>
              ))}
            </div>
          </details>
          <span className="text-muted px-1 text-xs sm:text-sm">
            {visibleQuestions.length} {visibleQuestions.length === 1 ? "question" : "questions"}
          </span>
          {difficulties.length > 0 ? (
            <label className="text-muted flex h-10 items-center gap-1.5 text-xs sm:ml-auto sm:h-11 sm:gap-2 sm:text-sm">
              <ListFilter size={15} aria-hidden="true" />
              <select
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value)}
                className="border-border bg-surface text-text h-10 rounded-sm border px-2.5 text-xs sm:h-11 sm:px-3 sm:text-sm"
                aria-label="Filter questions by difficulty"
              >
                <option value="all">All levels</option>
                {difficulties.map((item) => (
                  <option key={item} value={item}>{item}</option>
                ))}
              </select>
            </label>
          ) : null}
          {signedIn ? (
            <label className="text-muted flex h-10 items-center sm:h-11">
              <select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                className="border-border bg-surface text-text h-10 rounded-sm border px-2.5 text-xs sm:h-11 sm:px-3 sm:text-sm"
                aria-label="Filter questions by status"
              >
                <option value="all">All statuses</option>
                <option value="not-seen">Not seen</option>
                <option value="learning">Learning</option>
                <option value="confident">Confident</option>
                <option value="revisit">Revisit</option>
                <option value="bookmarked">Bookmarked</option>
                <option value="has-note">Has note</option>
              </select>
            </label>
          ) : null}
          <button
            type="button"
            onClick={() => setShortcutsOpen(true)}
            className="border-border bg-surface text-muted hover:text-text hidden h-11 w-11 items-center justify-center rounded-sm border md:flex"
            aria-label="View keyboard shortcuts"
          >
            <CircleHelp size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-4">
          {visibleQuestions.map((question, index) => (
            <div
              key={question.id}
              ref={(element) => {
                cardRefs.current[index] = element?.querySelector("article");
              }}
            >
              <QuestionCard
                question={question}
                index={questions.findIndex((item) => item.id === question.id) + 1}
                effectiveOpen={effectiveOpen(question)}
                onToggle={() => toggleQuestion(question)}
                deepLinked={initialQuestionId === question.id}
                signedIn={signedIn}
                userState={states[question.id] || null}
                onStateChange={changeState}
              />
            </div>
          ))}
        </div>

        <nav aria-label="Section navigation" className="mt-10 grid gap-3 sm:grid-cols-2">
          {prevSection ? (
            <Link
              href={`/guides/${guide.slug}/${prevSection.slug}`}
              onClick={() => window.scrollTo({ top: 0 })}
              className="border-border bg-surface hover:border-accent flex min-h-20 items-center gap-3 rounded-md border p-4"
            >
              <ChevronLeft size={18} className="text-muted" aria-hidden="true" />
              <span><span className="text-muted block text-xs">Previous section</span><span className="text-text mt-1 block text-sm font-semibold">{prevSection.title}</span></span>
            </Link>
          ) : <span />}
          {nextSection ? (
            <Link
              href={`/guides/${guide.slug}/${nextSection.slug}`}
              onClick={() => window.scrollTo({ top: 0 })}
              className="border-border bg-surface hover:border-accent flex min-h-20 items-center justify-end gap-3 rounded-md border p-4 text-right"
            >
              <span><span className="text-muted block text-xs">Next section</span><span className="text-text mt-1 block text-sm font-semibold">{nextSection.title}</span></span>
              <ChevronRight size={18} className="text-muted" aria-hidden="true" />
            </Link>
          ) : null}
        </nav>
      </PageContainer>

      <Modal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        title="Keyboard shortcuts"
        description="Move quickly while reading."
      >
        <dl className="divide-border border-border divide-y rounded-sm border">
          {[["j", "Next question"], ["k", "Previous question"], ["Enter / Space", "Toggle focused question"], ["1", "Learning"], ["2", "Confident"], ["3", "Revisit"], ["0", "Clear status"], ["b", "Toggle bookmark"], ["n", "Open notes"], ["a", "Show or hide all"], ["[", "Previous section"], ["]", "Next section"], ["?", "Open shortcuts"]].map(([key, label]) => (
            <div key={key} className="flex items-center justify-between px-4 py-3 text-sm">
              <dt className="text-muted">{label}</dt>
              <dd className="border-border bg-surface-2 text-text rounded-sm border px-2 py-1 font-mono text-xs">{key}</dd>
            </div>
          ))}
        </dl>
      </Modal>
    </div>
  );
}
