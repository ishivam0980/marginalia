"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, Copy, Lightbulb } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import { cn } from "@/lib/utils";
import { Bookmark, FileText } from "lucide-react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";
import { setStatusAction, toggleBookmarkAction, saveNoteAction, getNoteAction } from "@/server/actions/user";
import { addToReviewAction } from "@/server/actions/review";

export default function QuestionCard({
  question,
  index,
  effectiveOpen,
  onToggle,
  deepLinked,
  userState,
  signedIn,
  onStateChange,
}) {
  const [copied, setCopied] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [note, setNote] = useState("");
  const [noteStatus, setNoteStatus] = useState("");
  const [optimisticState, setOptimisticState] = useState(
    userState || { status: null, bookmarked: false, hasNote: false }
  );
  const cardRef = useRef(null);
  const noteTimer = useRef(null);
  const { toast } = useToast();

  useEffect(() => {
    if (!signedIn || !notesOpen) return;
    let active = true;
    getNoteAction({ questionId: question.id }).then((result) => {
      if (active && result.ok) setNote(result.data.note || "");
    });
    return () => {
      active = false;
    };
  }, [signedIn, notesOpen, question.id]);

  useEffect(() => {
    if (!deepLinked) return;
    const frame = window.requestAnimationFrame(() => {
      cardRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      cardRef.current?.classList.add("reader-highlight");
      window.setTimeout(() => cardRef.current?.classList.remove("reader-highlight"), 2200);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [deepLinked]);

  async function copyLink() {
    const url = new URL(window.location.href);
    url.searchParams.set("q", question.id);
    await navigator.clipboard.writeText(url.toString());
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  async function changeStatus(status) {
    if (!signedIn) return;
    const previous = optimisticState.status;
    setOptimisticState((current) => ({ ...current, status }));
    onStateChange?.(question.id, { ...optimisticState, status });
    const result = await setStatusAction({
      questionId: question.id,
      status,
      localDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
    });
    if (!result.ok) {
      setOptimisticState((current) => ({ ...current, status: previous }));
      onStateChange?.(question.id, { ...optimisticState, status: previous });
      toast("Could not update status.", "warning");
    }
  }

  async function toggleBookmark() {
    if (!signedIn) return;
    const previous = optimisticState.bookmarked;
    const next = !previous;
    setOptimisticState((current) => ({ ...current, bookmarked: next }));
    onStateChange?.(question.id, { ...optimisticState, bookmarked: next });
    const result = await toggleBookmarkAction({ questionId: question.id });
    if (!result.ok) {
      setOptimisticState((current) => ({ ...current, bookmarked: previous }));
      onStateChange?.(question.id, { ...optimisticState, bookmarked: previous });
      toast("Could not update bookmark.", "warning");
    }
  }

  function updateNote(value) {
    setNote(value);
    setNoteStatus("Saving");
    window.clearTimeout(noteTimer.current);
    noteTimer.current = window.setTimeout(async () => {
      const result = await saveNoteAction({ questionId: question.id, text: value });
      if (result.ok) {
        setNoteStatus("Saved");
        setOptimisticState((current) => ({ ...current, hasNote: Boolean(value) }));
        onStateChange?.(question.id, { ...optimisticState, hasNote: Boolean(value) });
      } else {
        setNoteStatus("Not saved");
        toast("Could not save note.", "warning");
      }
    }, 800);
  }

  async function addToReview() {
    const result = await addToReviewAction({ questionId: question.id });
    if (result.ok) {
      setOptimisticState((current) => ({
        ...current,
        dueDate: result.data.dueDate,
      }));
      toast("Added to review queue.", "success");
    } else {
      toast(result.error, "warning");
    }
  }

  function handleCardKey(event) {
    if (event.target !== cardRef.current) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      onToggle();
    } else if (signedIn && ["1", "2", "3", "0", "b", "n"].includes(event.key)) {
      event.preventDefault();
      if (event.key === "1") changeStatus("learning");
      if (event.key === "2") changeStatus("confident");
      if (event.key === "3") changeStatus("revisit");
      if (event.key === "0") changeStatus(null);
      if (event.key === "b") toggleBookmark();
      if (event.key === "n") {
        setNotesOpen(true);
        window.setTimeout(() => cardRef.current?.querySelector("textarea")?.focus(), 50);
      }
    }
  }

  return (
    <article
      ref={cardRef}
      id={`question-${question.id}`}
      tabIndex="0"
      onKeyDown={handleCardKey}
      className="border-border bg-surface scroll-mt-28 rounded-md border transition-[border-color,box-shadow] duration-200"
      aria-label={`Question ${index}: ${question.question}`}
    >
      <div className="flex flex-col gap-2.5 px-4 py-4 sm:flex-row sm:gap-3 sm:px-6 sm:py-5">
        <div className="flex items-center justify-between gap-2 sm:block sm:shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-muted font-mono text-xs leading-6">
              {String(index).padStart(2, "0")}
            </span>
            {signedIn ? (
              <span className="inline-flex items-center gap-1.5 sm:hidden">
                {optimisticState.status ? (
                  <span
                    aria-label={optimisticState.status}
                    className={cn(
                      "h-2 w-2 rounded-full",
                      optimisticState.status === "learning" && "bg-warning",
                      optimisticState.status === "confident" && "bg-success",
                      optimisticState.status === "revisit" && "bg-danger"
                    )}
                  />
                ) : (
                  <span aria-label="Not seen" className="border-border h-2 w-2 rounded-full border" />
                )}
                {optimisticState.bookmarked ? (
                  <Bookmark size={12} className="text-accent" fill="currentColor" aria-label="Bookmarked" />
                ) : null}
              </span>
            ) : null}
          </div>
          <div className="flex items-center gap-0.5 sm:hidden">
            {signedIn ? (
              <button
                type="button"
                onClick={toggleBookmark}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-sm",
                  optimisticState.bookmarked ? "text-accent" : "text-muted hover:text-text"
                )}
                aria-label={optimisticState.bookmarked ? "Remove bookmark" : "Bookmark question"}
              >
                <Bookmark size={15} fill={optimisticState.bookmarked ? "currentColor" : "none"} aria-hidden="true" />
              </button>
            ) : null}
            <button
              type="button"
              onClick={copyLink}
              className="text-muted hover:text-text flex h-9 w-9 items-center justify-center rounded-sm"
              aria-label={copied ? "Question link copied" : "Copy question link"}
              title={copied ? "Copied" : "Copy link"}
            >
              {copied ? <span className="text-success text-xs">✓</span> : <Copy size={15} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={effectiveOpen}
              aria-controls={`answer-${question.id}`}
              aria-label={effectiveOpen ? "Hide answer" : "Show answer"}
              className="text-text hover:bg-surface-2 flex h-9 items-center gap-1 rounded-sm px-2 text-xs font-medium"
            >
              <span>{effectiveOpen ? "Hide" : "Answer"}</span>
              <ChevronDown
                size={15}
                className={cn("transition-transform duration-200", effectiveOpen && "rotate-180")}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
        <div className="min-w-0 flex-1">
          {signedIn ? (
            <div className="mb-2 hidden items-center gap-2 sm:flex">
              {optimisticState.status ? (
                <span
                  aria-label={optimisticState.status}
                  className={cn(
                    "h-2 w-2 rounded-full",
                    optimisticState.status === "learning" && "bg-warning",
                    optimisticState.status === "confident" && "bg-success",
                    optimisticState.status === "revisit" && "bg-danger"
                  )}
                />
              ) : (
                <span aria-label="Not seen" className="border-border h-2 w-2 rounded-full border" />
              )}
              {optimisticState.bookmarked ? (
                <Bookmark size={13} className="text-accent" fill="currentColor" aria-label="Bookmarked" />
              ) : null}
            </div>
          ) : null}
          <div className="prose-guide max-w-none text-base font-semibold leading-7">
            <MarkdownRenderer>{question.question}</MarkdownRenderer>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {question.difficulty ? (
              <span className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs capitalize">
                {question.difficulty}
              </span>
            ) : null}
            {(question.tags || []).map((tag) => (
              <Link
                key={tag}
                href={`/search?tag=${encodeURIComponent(tag)}`}
                className="border-border bg-surface-2 text-muted rounded-full border px-2 py-1 text-xs"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
        <div className="hidden shrink-0 items-start gap-1 sm:flex">
          {signedIn ? (
            <button
              type="button"
              onClick={toggleBookmark}
              className={cn(
                "flex h-11 w-11 items-center justify-center rounded-sm",
                optimisticState.bookmarked ? "text-accent" : "text-muted hover:text-text"
              )}
              aria-label={optimisticState.bookmarked ? "Remove bookmark" : "Bookmark question"}
            >
              <Bookmark size={16} fill={optimisticState.bookmarked ? "currentColor" : "none"} aria-hidden="true" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={copyLink}
            className="text-muted hover:text-text flex h-11 w-11 items-center justify-center rounded-sm"
            aria-label={copied ? "Question link copied" : "Copy question link"}
            title={copied ? "Copied" : "Copy link"}
          >
            {copied ? <span className="text-success text-xs">✓</span> : <Copy size={16} aria-hidden="true" />}
          </button>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={effectiveOpen}
            aria-controls={`answer-${question.id}`}
            className="text-text hover:bg-surface-2 flex min-h-11 items-center gap-1 rounded-sm px-2 text-sm font-medium"
          >
            <span className="hidden sm:inline">{effectiveOpen ? "Hide answer" : "Show answer"}</span>
            <ChevronDown
              size={17}
              className={cn("transition-transform duration-200", effectiveOpen && "rotate-180")}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      <div
        id={`answer-${question.id}`}
        className={cn(
          "grid transition-[grid-template-rows] duration-300",
          effectiveOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        )}
      >
        <div className="overflow-hidden">
          <div className="border-border border-t px-4 py-4 sm:px-16 sm:py-6">
            <MarkdownRenderer>{question.answerMd || ""}</MarkdownRenderer>
            {question.hook ? (
              <aside className="border-warning bg-warning/10 mt-6 flex gap-3 rounded-md border-l-4 p-4">
                <Lightbulb size={18} className="text-warning mt-0.5 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-warning mb-1 text-xs font-semibold uppercase tracking-widest">Hook</p>
                  <MarkdownRenderer>{question.hook}</MarkdownRenderer>
                </div>
              </aside>
            ) : null}
            {signedIn ? (
              <div className="border-border mt-6 border-t pt-5">
                {optimisticState.status ? (
                  optimisticState.dueDate ? (
                    <p className="text-muted mb-3 text-xs">
                      {optimisticState.dueDate === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}` ? "Due today" : `Due ${optimisticState.dueDate}`}
                    </p>
                  ) : (
                    <button type="button" onClick={addToReview} className="text-accent mb-3 h-8 text-xs font-semibold">Add to review</button>
                  )
                ) : null}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    ["learning", "Learning"],
                    ["confident", "Confident"],
                    ["revisit", "Revisit"],
                  ].map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => changeStatus(value)}
                      className={cn(
                        "border-border h-10 rounded-sm border px-3 text-xs font-medium",
                        optimisticState.status === value ? "bg-accent text-accent-contrast border-accent" : "bg-surface text-text hover:bg-surface-2"
                      )}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => changeStatus(null)}
                    className="text-muted hover:text-text h-10 px-2 text-xs"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={toggleBookmark}
                    className={cn(
                      "border-border h-10 rounded-sm border px-3 text-xs sm:ml-auto",
                      optimisticState.bookmarked ? "text-accent" : "text-text"
                    )}
                  >
                    {optimisticState.bookmarked ? "Bookmarked" : "Bookmark"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotesOpen((value) => !value)}
                    className="border-border text-text h-10 rounded-sm border px-3 text-xs"
                  >
                    <FileText size={14} className="mr-1 inline" aria-hidden="true" />
                    Notes
                  </button>
                </div>
                {notesOpen ? (
                  <div className="mt-4">
                    <textarea
                      value={note}
                      maxLength={5000}
                      onChange={(event) => updateNote(event.target.value)}
                      className="border-border bg-surface text-text placeholder:text-muted h-28 w-full resize-y rounded-sm border p-3 text-sm outline-none focus:ring-2 focus:ring-focus-ring"
                      placeholder="Personal note..."
                    />
                    <div className="mt-2 flex justify-between text-xs">
                      <span className="text-muted">{noteStatus}</span>
                      <span className="text-muted">{note.length}/5000</span>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="border-border mt-6 flex items-center justify-between rounded-sm border p-3">
                <span className="text-muted text-sm">Sign in to track progress</span>
                <Link href="/signin" className="text-accent text-sm font-semibold">Sign in</Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
