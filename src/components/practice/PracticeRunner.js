"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Mic, Square } from "lucide-react";
import Modal from "@/components/ui/Modal";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";
import { ProgressBar, ProgressRing } from "@/components/ui/Feedback";
import PracticeSummary from "./PracticeSummary";
import { finishPracticeSessionAction } from "@/server/actions/practice";
import { useToast } from "@/components/ui/Toast";

export default function PracticeRunner({
  mode,
  questions,
  scope,
  signedIn,
  applyToStatus,
  options,
}) {
  const [deck, setDeck] = useState(questions);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [answerOpen, setAnswerOpen] = useState(false);
  const [attempts, setAttempts] = useState([]);
  const [exitOpen, setExitOpen] = useState(false);
  const [summary, setSummary] = useState(null);
  const [answerText, setAnswerText] = useState("");
  const [elapsed, setElapsed] = useState(0);
  const [reviewStep, setReviewStep] = useState(false);
  const [micStatus, setMicStatus] = useState("idle");
  const [remaining, setRemaining] = useState(options?.countdown ? Number(options.countdown) : null);
  const [mockRemaining, setMockRemaining] = useState(
    mode === "mock" && options?.minutes && options.minutes !== "0"
      ? Number(options.minutes) * 60
      : null
  );
  const recognitionRef = useRef(null);
  const startedAt = useRef(null);
  const questionStarted = useRef(null);
  const { toast } = useToast();

  const card = deck[index];

  useEffect(() => {
    startedAt.current = new Date().toISOString();
    questionStarted.current = Date.now();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    questionStarted.current = Date.now();
    if (mode === "quiz" && options?.countdown && options.countdown !== "off") {
      window.queueMicrotask(() => setRemaining(Number(options.countdown)));
    }
    if (mode === "mock" && options?.minutes && options.minutes !== "0") {
      window.queueMicrotask(() => setMockRemaining(Number(options.minutes) * 60));
    } else if (mode === "mock") {
      window.queueMicrotask(() => setMockRemaining(null));
    }
  }, [index, mode, options?.countdown, options?.minutes]);

  useEffect(() => {
    if (mode !== "mock" || options?.readAloud !== "1" || typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(card?.question || "");
    window.speechSynthesis.speak(utterance);
  }, [card?.question, mode, options?.readAloud]);

  useEffect(() => {
    if (mode !== "mock" || mockRemaining === null) return;
    if (mockRemaining <= 0) {
      window.queueMicrotask(() => {
        setReviewStep(true);
        setAnswerOpen(true);
      });
      return;
    }
    const timer = window.setTimeout(() => setMockRemaining((value) => (value === null ? null : value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [mode, mockRemaining]);

  function toggleMic() {
    if (typeof window === "undefined") return;
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setMicStatus("unsupported");
      return;
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setMicStatus("idle");
      return;
    }
    const recognition = new Recognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-IN";
    recognition.onresult = (event) => {
      let transcript = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        transcript += event.results[index][0].transcript;
      }
      if (transcript) setAnswerText((value) => `${value}${value ? " " : ""}${transcript}`.slice(0, 3000));
    };
    recognition.onstart = () => setMicStatus("listening");
    recognition.onerror = (event) => setMicStatus(event.error === "not-allowed" ? "denied" : event.error === "network" ? "network" : "error");
    recognition.onend = () => {
      recognitionRef.current = null;
      setMicStatus((value) => value === "listening" ? "idle" : value);
    };
    recognition.start();
    recognitionRef.current = recognition;
  }

  async function finish(nextAttempts) {
    if (signedIn) {
      const result = await finishPracticeSessionAction({
        mode,
        scope,
        attempts: nextAttempts.map((attempt) => ({
          questionId: attempt.questionId,
          guideId: attempt.guideId,
          sectionId: attempt.sectionId,
          result: attempt.result,
          timeSpentSec: attempt.timeSpentSec,
          answerText: attempt.answerText || "",
        })),
        startedAt: startedAt.current,
        localDate: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, "0")}-${String(new Date().getDate()).padStart(2, "0")}`,
        applyToStatus,
      });
      if (!result.ok) toast(result.error, "warning");
      if (result.ok) setSummary(result.data);
    } else {
      const totals = nextAttempts.reduce((sum, attempt) => ({
        got: sum.got + (attempt.result === "got" ? 1 : 0),
        partial: sum.partial + (attempt.result === "partial" ? 1 : 0),
        missed: sum.missed + (attempt.result === "missed" ? 1 : 0),
      }), { got: 0, partial: 0, missed: 0 });
      const score = nextAttempts.length
        ? Math.round(((totals.got + totals.partial * 0.5) / nextAttempts.length) * 100)
        : 0;
      setSummary({ totals, score, durationSec: elapsed });
    }
  }

  function currentTimeSpent() {
    return Math.max(0, Math.round((Date.now() - questionStarted.current) / 1000));
  }

  function record(result) {
    if (!card) return;
    const attempt = {
      questionId: card.id,
      guideId: card.guide?.id,
      sectionId: card.section?.id,
      result,
      timeSpentSec: currentTimeSpent(),
      answerText,
      question: card.question,
      guide: card.guide,
      section: card.section,
    };
    const next = [...attempts, attempt];
    setAttempts(next);
    setAnswerText("");
    setAnswerOpen(false);
    setFlipped(false);
    setReviewStep(false);
    if (options?.requeue && result === "missed") {
      setDeck((current) => [...current, card]);
    }
    if (index >= deck.length - 1) finish(next);
    else setIndex((value) => value + 1);
  }

  useEffect(() => {
    function keydown(event) {
      if (event.target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (mode === "flashcards") {
        if (event.key === " ") {
          event.preventDefault();
          setFlipped((value) => !value);
        } else if (flipped && event.key === "ArrowLeft") record("missed");
        else if (flipped && event.key === "ArrowRight") record("got");
      }
      if (mode === "quiz") {
        if (event.key === "Enter" && !answerOpen) setAnswerOpen(true);
        else if (answerOpen && event.key === "1") record("missed");
        else if (answerOpen && event.key === "2") record("partial");
        else if (answerOpen && event.key === "3") record("got");
        else if (event.key.toLower === "n") record("missed");
      }
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });

  async function savePartial() {
    if (attempts.length) await finish(attempts);
    setExitOpen(false);
  }

  if (summary) {
    const missed = attempts
      .filter((attempt) => attempt.result === "missed")
      .map((attempt) => ({
        id: attempt.questionId,
        question: attempt.question,
        guide: attempt.guide,
        section: attempt.section,
      }));
    return (
      <PracticeSummary
        summary={summary}
        mode={mode}
        missed={missed}
        missedHref={`/practice/${mode}?start=1&count=50&source=all`}
      />
    );
  }

  if (!card) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center px-6 text-center">
        <div><p className="text-muted">No practice questions matched.</p></div>
      </div>
    );
  }

  return (
    <div className="bg-bg fixed inset-0 z-[60] overflow-y-auto pb-28 sm:pb-8">
      <div className="border-border bg-bg/95 sticky top-0 z-10 flex h-14 items-center border-b px-4">
        <button type="button" onClick={() => setExitOpen(true)} className="text-muted flex h-11 items-center gap-2 text-sm"><ArrowLeft size={16} /> Exit</button>
        <div className="mx-4 flex-1"><ProgressBar value={((index + 1) / deck.length) * 100} /></div>
        <span className="text-muted text-xs">{index + 1} / {deck.length}</span>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-8">
        {mode === "mock" && mockRemaining !== null ? (
          <div className="mb-6 flex justify-end">
            <div className={mockRemaining <= (Number(options.minutes) * 60 * 0.2) ? "text-danger" : "text-text"}>
              <ProgressRing
                value={(mockRemaining / (Number(options.minutes) * 60)) * 100}
                size={72}
                label={`${mockRemaining} seconds remaining`}
              />
            </div>
          </div>
        ) : null}
        {mode === "flashcards" ? (
          <button type="button" onClick={() => setFlipped((value) => !value)} className="border-border bg-surface min-h-[320px] w-full rounded-md border p-6 text-left sm:min-h-[420px]">
            <p className="text-muted text-xs">{card.guide?.title} · {card.section?.title}</p>
            <h1 className="font-heading text-text mt-5 text-3xl font-semibold leading-tight sm:text-4xl">{card.question}</h1>
            {flipped ? (
              <div className="border-border mt-6 border-t pt-5">
                <MarkdownRenderer>{card.answerMd || ""}</MarkdownRenderer>
                {card.hook ? <p className="text-muted mt-4 text-sm"><strong>Hook:</strong> {card.hook}</p> : null}
              </div>
            ) : (
              <p className="text-muted mt-8 text-sm">Tap to reveal answer</p>
            )}
          </button>
        ) : (
          <>
            <p className="text-muted text-xs">{card.guide?.title} · {card.section?.title}</p>
            <h1 className="font-heading text-text mt-4 text-3xl font-semibold leading-tight sm:text-4xl">{card.question}</h1>
            {mode === "mock" ? (
              <>
                {options?.voice === "1" ? (
                  <div className="mt-5">
                    <button type="button" onClick={toggleMic} className="border-border bg-surface text-text flex h-11 items-center gap-2 rounded-sm border px-4 text-sm">
                      {micStatus === "listening" ? <Square size={15} /> : <Mic size={15} />}
                      {micStatus === "listening" ? "Stop microphone" : "Start microphone"}
                    </button>
                    {micStatus === "unsupported" ? <p className="text-muted mt-2 text-xs">Voice answers are not supported in this browser.</p> : null}
                    {micStatus === "denied" ? <p className="text-danger mt-2 text-xs">Microphone permission was denied.</p> : null}
                    {micStatus === "network" ? <p className="text-danger mt-2 text-xs">Voice recognition network error.</p> : null}
                  </div>
                ) : null}
                <textarea value={answerText} onChange={(event) => setAnswerText(event.target.value)} maxLength={3000} placeholder="Notes or answer..." className="border-border bg-surface text-text mt-4 h-36 w-full resize-y rounded-sm border p-4 text-sm outline-none focus:ring-2 focus:ring-focus-ring" />
              </>
            ) : (
              <textarea value={answerText} onChange={(event) => setAnswerText(event.target.value)} maxLength={3000} placeholder="Optional prediction or answer..." className="border-border bg-surface text-text mt-6 h-28 w-full resize-y rounded-sm border p-4 text-sm outline-none focus:ring-2 focus:ring-focus-ring" />
            )}
            {answerOpen || mode === "mock" ? (
              <div className="mt-6">
                {mode === "mock" && reviewStep ? (
                  <div className="border-border bg-surface rounded-md border p-5">
                    <p className="text-muted mb-3 text-xs">Model answer</p>
                    <MarkdownRenderer>{card.answerMd || ""}</MarkdownRenderer>
                  </div>
                ) : (
                  <div className="border-border bg-surface rounded-md border p-5"><MarkdownRenderer>{card.answerMd || ""}</MarkdownRenderer></div>
                )}
              </div>
            ) : (
              <button type="button" onClick={() => setAnswerOpen(true)} className="bg-accent text-accent-contrast mt-6 h-12 rounded-sm px-5 text-sm">Reveal answer</button>
            )}
          </>
        )}
      </div>

      {mode === "flashcards" && flipped ? (
        <div className="border-border bg-surface fixed inset-x-0 bottom-0 z-20 grid grid-cols-2 gap-2 border-t p-3 sm:static sm:mx-auto sm:max-w-3xl sm:border-0 sm:bg-transparent sm:px-8">
          <button type="button" onClick={() => record("missed")} className="border-border bg-surface text-text h-14 rounded-sm border text-sm">Still learning</button>
          <button type="button" onClick={() => record("got")} className="bg-accent text-accent-contrast h-14 rounded-sm text-sm">Got it</button>
        </div>
      ) : null}
      {mode !== "flashcards" && (answerOpen || mode === "mock") ? (
        <div className="border-border bg-surface fixed inset-x-0 bottom-0 z-20 grid grid-cols-3 gap-2 border-t p-3 sm:static sm:mx-auto sm:max-w-3xl sm:border-0 sm:bg-transparent sm:px-8">
          {mode === "quiz" ? (
            <>
              <button type="button" onClick={() => record("missed")} className="border-border h-14 rounded-sm border text-sm">1 Missed</button>
              <button type="button" onClick={() => record("partial")} className="border-border h-14 rounded-sm border text-sm">2 Partial</button>
              <button type="button" onClick={() => record("got")} className="bg-accent text-accent-contrast h-14 rounded-sm text-sm">3 Got it</button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => record("missed")} className="border-border h-14 rounded-sm border text-sm">Missed</button>
              <button type="button" onClick={() => { setReviewStep(true); }} className="border-border h-14 rounded-sm border text-sm">Review</button>
              <button type="button" onClick={() => record("got")} className="bg-accent text-accent-contrast h-14 rounded-sm text-sm">Nailed it</button>
            </>
          )}
        </div>
      ) : null}

      <Modal open={exitOpen} onClose={() => setExitOpen(false)} title="Exit practice?" description="Save the attempts completed so far, or discard the session.">
        <div className="flex justify-end gap-2">
          <button type="button" onClick={() => setExitOpen(false)} className="border-border h-11 rounded-sm border px-4 text-sm">Keep going</button>
          <button type="button" onClick={savePartial} disabled={!attempts.length} className="bg-accent text-accent-contrast h-11 rounded-sm px-4 text-sm disabled:opacity-50">Save progress</button>
        </div>
      </Modal>
    </div>
  );
}
