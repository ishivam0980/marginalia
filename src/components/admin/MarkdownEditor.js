"use client";

import { useState } from "react";
import MarkdownRenderer from "@/components/reader/MarkdownRenderer";

export default function MarkdownEditor({ value, onChange, label = "Answer" }) {
  const [mode, setMode] = useState("write");

  function insert(before, after = "", placeholder = "") {
    const textarea = document.querySelector(`[data-editor="${label}"]`);
    if (!textarea) return;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = value.slice(start, end) || placeholder;
    const next = `${value.slice(0, start)}${before}${selected}${after}${value.slice(end)}`;
    onChange(next);
    requestAnimationFrame(() => {
      textarea.focus();
      textarea.setSelectionRange(start + before.length, start + before.length + selected.length);
    });
  }

  function handleKeyDown(event) {
    if (event.key === "Tab") {
      event.preventDefault();
      const start = event.currentTarget.selectionStart;
      const end = event.currentTarget.selectionEnd;
      onChange(`${value.slice(0, start)}  ${value.slice(end)}`);
      requestAnimationFrame(() => event.currentTarget.setSelectionRange(start + 2, start + 2));
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
      event.preventDefault();
      insert("**", "**", "bold text");
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "i") {
      event.preventDefault();
      insert("*", "*", "italic text");
    }
  }

  const tools = [
    ["Bold", "**", "**", "bold text"],
    ["Italic", "*", "*", "italic text"],
    ["Code", "`", "`", "code"],
    ["Code block", "```js\n", "\n```", "code"],
    ["Bullet", "- ", "", "List item"],
    ["Numbered", "1. ", "", "List item"],
    ["Link", "[", "](https://example.com)", "link text"],
    ["Table", "| Column | Column |\n| --- | --- |\n| ", " |  |\n", "Value"],
  ];

  return (
    <div>
      <div className="border-border mb-2 flex flex-wrap items-center gap-1 border-b pb-2">
        <div className="mr-auto flex overflow-hidden rounded-sm border border-border">
          <button type="button" onClick={() => setMode("write")} className={`h-9 px-3 text-xs ${mode === "write" ? "bg-accent text-accent-contrast" : "text-text"}`}>Write</button>
          <button type="button" onClick={() => setMode("preview")} className={`h-9 px-3 text-xs ${mode === "preview" ? "bg-accent text-accent-contrast" : "text-text"}`}>Preview</button>
        </div>
        {tools.map(([name, before, after, placeholder]) => (
          <button key={name} type="button" onClick={() => insert(before, after, placeholder)} className="border-border text-muted h-9 rounded-sm border px-2 text-xs">{name}</button>
        ))}
      </div>
      {mode === "write" ? (
        <textarea
          data-editor={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          className="border-border bg-code-bg text-code-text h-[520px] w-full resize-y rounded-sm border p-4 font-mono text-sm leading-7 outline-none focus:ring-2 focus:ring-focus-ring"
          aria-label={label}
        />
      ) : (
        <div className="border-border min-h-[520px] rounded-sm border p-5">
          <MarkdownRenderer>{value || ""}</MarkdownRenderer>
        </div>
      )}
    </div>
  );
}
