"use client";

import { useState } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize from "rehype-sanitize";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import javascript from "highlight.js/lib/languages/javascript";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import css from "highlight.js/lib/languages/css";
import json from "highlight.js/lib/languages/json";
import sql from "highlight.js/lib/languages/sql";
import bash from "highlight.js/lib/languages/bash";
import yaml from "highlight.js/lib/languages/yaml";
import python from "highlight.js/lib/languages/python";
import java from "highlight.js/lib/languages/java";
import cpp from "highlight.js/lib/languages/cpp";
import dockerfile from "highlight.js/lib/languages/dockerfile";
import plaintext from "highlight.js/lib/languages/plaintext";
import { Check, Copy } from "lucide-react";
import { markdownSanitizeSchema } from "@/lib/markdown-safety";

const readerLanguages = {
  javascript,
  typescript,
  xml,
  css,
  json,
  sql,
  bash,
  yaml,
  python,
  java,
  cpp,
  dockerfile,
  plaintext,
};

function CodeBlock({ className, children }) {
  const [copied, setCopied] = useState(false);
  const raw = String(children).replace(/\n$/, "");
  const language = className?.match(/language-([\w-]+)/)?.[1] || "text";

  async function copy() {
    await navigator.clipboard.writeText(raw);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  return (
    <div className="border-border bg-code-bg relative my-5 overflow-hidden rounded-md border">
      <div className="border-border flex h-10 items-center justify-between border-b px-3">
        <span className="text-muted font-mono text-xs uppercase">{language}</span>
        <button
          type="button"
          onClick={copy}
          className="text-muted hover:text-text flex h-8 items-center gap-1.5 rounded-sm px-2 text-xs"
          aria-label={copied ? "Code copied" : "Copy code"}
        >
          {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="m-0 max-w-full overflow-x-auto border-0 p-4 whitespace-pre">
        <code className={className}>{children}</code>
      </pre>
    </div>
  );
}

export default function MarkdownRenderer({ children, className = "" }) {
  return (
    <div className={`prose-guide ${className}`}>
      <Markdown
        skipHtml
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[
          rehypeSlug,
          [
            rehypeAutolinkHeadings,
            {
              behavior: "wrap",
              properties: { className: ["heading-anchor"] },
            },
          ],
          [
            rehypeSanitize,
            markdownSanitizeSchema,
          ],
          [
            rehypeHighlight,
            {
              languages: readerLanguages,
              aliases: {
                js: "javascript",
                jsx: "javascript",
                ts: "typescript",
                tsx: "typescript",
                html: "xml",
                sh: "bash",
                yml: "yaml",
                "c++": "cpp",
              },
            },
          ],
        ]}
        components={{
          pre: ({ children: preChildren }) => {
            const codeElement = preChildren?.props ? preChildren : null;
            const className = codeElement?.props?.className || "";
            const rawChildren = codeElement?.props?.children ?? preChildren;
            return <CodeBlock className={className}>{rawChildren}</CodeBlock>;
          },
          code: (props) => {
            if (props.className) return <code {...props} />;
            return <code {...props} />;
          },
          a: ({ href, children: linkChildren }) => (
            <a href={href} target="_blank" rel="noopener noreferrer">
              {linkChildren}
            </a>
          ),
          table: ({ children: tableChildren }) => (
            <div className="max-w-full overflow-x-auto">
              <table>{tableChildren}</table>
            </div>
          ),
        }}
      >
        {children || ""}
      </Markdown>
    </div>
  );
}
