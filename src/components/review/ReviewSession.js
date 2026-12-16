"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import { ProgressBar } from "@/components/ui/Feedback";
import { useToast } from "@/components/ui/Toast";
import { rateReviewAction, undoReviewAction, suspendCardAction } from "@/server/actions/review";

export default function ReviewSession({ cards, guideSlug, onExit }) {
  const router = useRouter();
  const [queue, setQueue] = useState(cards);
  const [index, setIndex] = useState(0);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [showSummary, setShowSummary] = useState(false);
  const [counts, setCounts] = useState({ again: 0, hard: 0, good: 0, easy: 0 });
  const [startTime] = useState(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const undoStack = useRef([]);
  const { toast } = useToast();

  const card = queue[index];

  useEffect(() => {
    function keydown(event) {
      if (event.target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (event.key === "Escape") {
        onExit();
      } else if ((event.key === " " || event.key === "Enter") && !answerOpen) {
        event.preventDefault();
        setAnswerOpen(true);
      } else if (answerOpen && ["1", "2", "3", "4"].includes(event.key)) {
        const rating = ["again", "hard", "good", "easy"][Number(event.key) - 1];
        rateCard(rating);
      } else if (event.key.toLowerCase() === "s" && card) {
        suspendCardAction({ questionId: card.questionId, suspended: true });
        setQueue((current) => current.filter((item) => item.questionId !== card.questionId));
        setAnswerOpen(false);
      } else if (event.key.toLowerCase() === "u") {
        undoLast();
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  async function rateCard(rating) {
    if (!card) return;
    const previous = { ...card, reviewDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}` };
    undoStack.current.push(previous);
    setCounts((current) => ({ ...current, [rating]: current[rating] + 1 }));
    setQueue((current) => current.filter((_, itemIndex) => itemIndex !== index));
    setAnswerOpen(false);
    if (index >= queue.length - 1) {
      setElapsed(Math.round((Date.now() - startTime) / 1000));
      setShowSummary(true);
    }
    else setIndex((value) => Math.min(value, queue.length - 2));
    const result = await rateReviewAction({
      questionId: card.questionId,
      rating,
      localDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
    });
    if (!result.ok) {
      setQueue((current) => {
        const next = [...current];
        next.splice(index, 0, card);
        return next;
      });
      setCounts((current) => ({ ...current, [rating]: current[rating] - 1 }));
      toast("Could not save rating.", "warning");
    }
  }

  async function undoLast() {
    const previous = undoStack.current.pop();
    if (!previous) return;
    setQueue((current) => {
      const next = [...current];
      next.splice(Math.min(index, next.length), 0, previous);
      return next;
    });
    setShowSummary(false);
    setAnswerOpen(false);
    const rating = previous.lastRating;
    if (rating) setCounts((current) => ({ ...current, [rating]: Math.max(0, current[rating] - 1) }));
    await undoReviewAction({ questionId: previous.questionId, previousCard: previous });
  }

  if (showSummary) {
    const total = Object.values(counts).reduce((sum, value) => sum + value, 0);
    return (
      <div className="bg-bg fixed inset-0 z-[60] overflow-y-auto px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-accent font-mono text-xs uppercase tracking-widest">Session complete</p>
          <h1 className="font-heading text-text mt-4 text-4xl font-semibold">Review summary</h1>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Object.entries(counts).map(([label, count]) => (
              <div key={label} className="border-border bg-surface rounded-md border p-4">
                <p className="text-muted text-xs capitalize">{label}</p>
                <p className="font-heading text-text mt-2 text-3xl font-semibold">{count}</p>
              </div>
            ))}
          </div>
          <p className="text-muted mt-5 text-sm">{total} cards reviewed · {elapsed} seconds</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => router.push("/dashboard")} className="border-border h-11 rounded-sm border px-4 text-sm">Dashboard</button>
            <button type="button" onClick={() => router.refresh()} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm">Continue</button>
          </div>
        </div>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="bg-bg fixed inset-0 z-[60] flex items-center justify-center px-6 text-center">
        <div>
          <p className="text-accent font-mono text-xs uppercase tracking-widest">Queue clear</p>
          <h1 className="font-heading text-text mt-3 text-4xl font-semibold">All caught up</h1>
          <button type="button" onClick={onExit} className="border-border mt-6 h-11 rounded-sm border px-4 text-sm">Exit review</button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-bg fixed inset-0 z-[60] overflow-y-auto pb-28 sm:pb-8">
      <div className="border-border bg-bg/95 sticky top-0 z-10 flex h-14 items-center border-b px-4">
        <button type="button" onClick={onExit} className="text-muted flex h-11 items-center gap-2 text-sm"><ArrowLeft size={16} /> Exit</button>
        <div className="ml-auto w-40"><ProgressBar value={(index / Math.max(1, queue.length + index)) * 100} /></div>
      </div>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        <p className="text-muted text-xs">{card.guide?.title} · {card.section?.title}</p>
        <h1 className="font-heading text-text mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{card.question}</h1>
        {!answerOpen ? (
          <button type="button" onClick={() => setAnswerOpen(true)} className="bg-accent text-accent-contrast mt-8 h-12 rounded-sm px-5 text-sm">Show answer</button>
        ) : (
          <div className="mt-8">
            <div className="border-border bg-surface rounded-md border p-5">
              <MarkdownRenderer>{card.answerMd || ""}</MarkdownRenderer>
              {card.hook ? (
                <aside className="border-warning bg-warning/10 mt-6 border-l-4 p-4">
                  <p className="text-warning text-xs font-semibold uppercase">Hook</p>
                  <MarkdownRenderer>{card.hook}</MarkdownRenderer>
                </aside>
              ) : null}
            </div>
          </div>
        )}
      </div>
      {answerOpen ? (
        <div className="border-border bg-surface fixed inset-x-0 bottom-0 z-20 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:static sm:mx-auto sm:max-w-3xl sm:border-0 sm:bg-transparent sm:px-8">
          <div className="grid grid-cols-4 gap-2">
            {[["again", "Again"], ["hard", "Hard"], ["good", "Good"], ["easy", "Easy"]].map(([rating, label], ratingIndex) => (
              <button key={rating} type="button" onClick={() => rateCard(rating)} className="border-border bg-surface text-text min-h-14 rounded-sm border px-2 text-xs font-semibold sm:h-16">
                {label}<span className="text-muted block mt-1">{card.preview?.[rating] || ratingIndex + 1}d</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
