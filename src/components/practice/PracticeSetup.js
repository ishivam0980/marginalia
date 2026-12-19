"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Select, Input } from "@/components/ui/Fields";
import Card from "@/components/ui/Card";
import { Switch } from "@/components/ui/Toggle";

export default function PracticeSetup({
  mode,
  signedIn,
  guides,
  sections,
  initial,
  matched,
  start,
}) {
  const router = useRouter();
  const [guide, setGuide] = useState(initial.guide || "");
  const [source, setSource] = useState(initial.source || "all");
  const [count, setCount] = useState(initial.count || 10);
  const [shuffle, setShuffle] = useState(initial.shuffle !== "0");
  const [outputOnly, setOutputOnly] = useState(initial.outputOnly === "1");
  const [applyStatus, setApplyStatus] = useState(initial.applyStatus !== "0");
  const [requeue, setRequeue] = useState(initial.requeue !== "0");
  const [modeOptions, setModeOptions] = useState({});

  function startPractice() {
    const params = new URLSearchParams({
      start: "1",
      count: String(count),
      shuffle: shuffle ? "1" : "0",
      outputOnly: outputOnly ? "1" : "0",
      applyStatus: applyStatus ? "1" : "0",
      requeue: requeue ? "1" : "0",
    });
    if (guide) params.set("guide", guide);
    if (signedIn && source !== "all") params.set("source", source);
    Object.entries(modeOptions).forEach(([key, value]) => {
      if (value !== "" && value != null) params.set(key, String(value));
    });
    router.push(`/practice/${mode}?${params.toString()}`);
  }

  return (
    <Card hover={false} className="p-4 sm:p-5">
      <div className="grid gap-4 md:grid-cols-2 md:gap-5">
        <label className="text-text text-sm">
          Guide
          <Select className="mt-2" value={guide} onChange={(event) => setGuide(event.target.value)}>
            <option value="">All guides</option>
            {guides.map((item) => <option key={item.slug} value={item.slug}>{item.title}</option>)}
          </Select>
        </label>
        {signedIn ? (
          <label className="text-text text-sm">
            Source
            <Select className="mt-2" value={source} onChange={(event) => setSource(event.target.value)}>
              <option value="all">All</option>
              <option value="not-seen">Not seen</option>
              <option value="learning">Learning</option>
              <option value="revisit">Revisit</option>
              <option value="confident">Confident</option>
              <option value="bookmarked">Bookmarked</option>
              <option value="due-for-review">Due for review</option>
            </Select>
          </label>
        ) : null}
        <div>
          <p className="text-text mb-2 text-sm">Count</p>
          <div className="flex flex-wrap gap-2">
            {[5, 10, 20, 30, 50].map((value) => (
              <button key={value} type="button" onClick={() => setCount(value)} className={count === value ? "bg-accent text-accent-contrast h-10 rounded-sm px-3 text-sm" : "border-border text-text h-10 rounded-sm border px-3 text-sm"}>
                {value}
              </button>
            ))}
          </div>
        </div>
        <Switch checked={shuffle} onClick={() => setShuffle((value) => !value)} label="Shuffle questions" />
        {mode === "flashcards" ? (
          <>
            <Switch checked={requeue} onClick={() => setRequeue((value) => !value)} label="Re-queue missed cards" />
            {signedIn ? <Switch checked={applyStatus} onClick={() => setApplyStatus((value) => !value)} label="Update my status" /> : null}
          </>
        ) : null}
        {mode === "quiz" ? (
          <>
            <Switch checked={outputOnly} onClick={() => setOutputOnly((value) => !value)} label="Predict the output" />
            <label className="text-text text-sm">
              Countdown
              <Select className="mt-2" value={modeOptions.countdown || "off"} onChange={(event) => setModeOptions((current) => ({ ...current, countdown: event.target.value }))}>
                <option value="off">Off</option>
                <option value="30">30 seconds</option>
                <option value="60">60 seconds</option>
                <option value="120">120 seconds</option>
              </Select>
            </label>
            {signedIn ? <Switch checked={applyStatus} onClick={() => setApplyStatus((value) => !value)} label="Update my status" /> : null}
          </>
        ) : null}
        {mode === "mock" ? (
          <>
            <label className="text-text text-sm">
              Time per question
              <Select className="mt-2" value={modeOptions.minutes || "2"} onChange={(event) => setModeOptions((current) => ({ ...current, minutes: event.target.value }))}>
                <option value="1">1 minute</option>
                <option value="2">2 minutes</option>
                <option value="3">3 minutes</option>
                <option value="5">5 minutes</option>
                <option value="0">Unlimited</option>
              </Select>
            </label>
            <Switch checked={modeOptions.readAloud === "1"} onClick={() => setModeOptions((current) => ({ ...current, readAloud: current.readAloud === "1" ? "0" : "1" }))} label="Read questions aloud" />
            <Switch checked={modeOptions.voice === "1"} onClick={() => setModeOptions((current) => ({ ...current, voice: current.voice === "1" ? "0" : "1" }))} label="Voice answer" />
            {signedIn ? <Switch checked={applyStatus} onClick={() => setApplyStatus((value) => !value)} label="Update my status" /> : null}
          </>
        ) : null}
      </div>
      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-muted text-sm">{matched} questions match</p>
        <button type="button" onClick={startPractice} disabled={!matched} className="bg-accent text-accent-contrast h-11 rounded-sm px-5 text-sm disabled:opacity-50">Start practice</button>
      </div>
    </Card>
  );
}
