import TurndownService from "turndown";
import { gfm } from "turndown-plugin-gfm";
import * as cheerio from "cheerio";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeStringify from "rehype-stringify";

const GUIDE_DEFAULT_LANG = {
  "javascript-core": "js",
  typescript: "ts",
  "html-css-dom-browser-fundamentals": "html",
  react: "jsx",
  "next-js-and-rendering-strategies": "jsx",
  "node-js-express-and-backend-engineering": "js",
  "api-design-authentication-and-web-security": "js",
  "sql-and-postgresql": "sql",
  "mongodb-and-mongoose": "js",
  "microservices-messaging-and-distributed-systems-basics": "js",
  "git-and-github": "bash",
  "docker-cloud-basics-and-ci-cd": "yaml",
  "aws-for-developers": "json",
  "object-oriented-programming": "java",
  "operating-systems": "bash",
  "computer-networks": "bash",
  "dbms-theory": "sql",
  "ai-llms-and-generative-ai-for-developers": "python",
  "behavioral-and-hr-round": "text",
};

const KNOWN_HANDLED_TAGS = new Set([
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "code",
  "pre",
  "strong",
  "b",
  "em",
  "i",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "blockquote",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "a",
  "hr",
  "div",
  "span",
  "small",
]);

export function guessLanguage(code, guideSlug) {
  const trimmed = String(code || "").trim();
  const fallback = GUIDE_DEFAULT_LANG[guideSlug] || "text";
  if (!trimmed) return fallback;

  if (/^\s*\{[\s\S]*\}\s*$|^\s*\[[\s\S]*\]\s*$/.test(trimmed) && /"[^"]+"\s*:/.test(trimmed)) {
    return "json";
  }
  if (/^\s*(FROM|RUN|CMD|ENTRYPOINT|WORKDIR|COPY|EXPOSE|ENV)\b/m.test(trimmed)) {
    return "dockerfile";
  }
  if (/\b(SELECT|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE|ALTER\s+TABLE|EXPLAIN\s+ANALYZE)\b/i.test(trimmed)) {
    return "sql";
  }
  if (/^<!DOCTYPE|<html|<head|<body|<div|<section|<button|<form/i.test(trimmed)) {
    return "html";
  }
  if (/^[.#a-zA-Z0-9_-]+\s*\{[\s\S]*:\s*[^;]+;/.test(trimmed)) {
    return "css";
  }
  if (/^\s*(git|docker|kubectl|npm|npx|curl|ls|cd|chmod|grep|awk|ps|kill)\b/m.test(trimmed)) {
    return "bash";
  }
  if (/\b(interface|type\s+\w+\s*=|:\s*(string|number|boolean|unknown|never|Record<))\b/.test(trimmed)) {
    return "ts";
  }
  if (/<[A-Z]\w*[\s/>]|useState|useEffect|className=/.test(trimmed)) {
    return "tsx";
  }
  if (/\b(public\s+class|System\.out\.println|@Override)\b/.test(trimmed)) {
    return "java";
  }
  if (/\b(#include|std::|cout\s*<<)\b/.test(trimmed)) {
    return "cpp";
  }
  if (/\b(def\s+\w+\(|import\s+\w+\s+as\s+|from\s+\w+\s+import)\b/.test(trimmed)) {
    return "python";
  }
  if (/\b(const|let|var|function|async\s+function|=>|console\.log|module\.exports)\b/.test(trimmed)) {
    return "js";
  }
  if (/^\s*[\w-]+:\s*($|\S)/m.test(trimmed) && !/[;{}]/.test(trimmed)) {
    return "yaml";
  }
  return fallback;
}

export function cleanHookText(raw) {
  return String(raw || "")
    .replace(/^\s*💡\s*/u, "")
    .replace(/^\s*(?:memory\s+)?hook\s*:\s*/i, "")
    .trim();
}

function createTurndown(guideSlug) {
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced",
    bulletListMarker: "-",
    emDelimiter: "*",
  });
  td.use(gfm);

  td.addRule("fencedPreCode", {
    filter: (node) =>
      node.nodeName === "PRE" &&
      node.firstChild &&
      node.firstChild.nodeName === "CODE",
    replacement: (_content, node) => {
      const codeNode = node.firstChild;
      const classAttr = codeNode.getAttribute?.("class") || "";
      const langMatch = classAttr.match(/language-([\w-]+)/);
      const rawCode = (codeNode.textContent || "").replace(/^\n+|\n+$/g, "");
      const lang = langMatch ? langMatch[1] : guessLanguage(rawCode, guideSlug);
      return `\n\n\`\`\`${lang}\n${rawCode}\n\`\`\`\n\n`;
    },
  });

  td.addRule("plainPre", {
    filter: (node) =>
      node.nodeName === "PRE" &&
      (!node.firstChild || node.firstChild.nodeName !== "CODE"),
    replacement: (_content, node) => {
      const rawCode = (node.textContent || "").replace(/^\n+|\n+$/g, "");
      const lang = guessLanguage(rawCode, guideSlug);
      return `\n\n\`\`\`${lang}\n${rawCode}\n\`\`\`\n\n`;
    },
  });

  return td;
}

function formatCompactInline(text) {
  return String(text || "").replace(/«([^»]+)»/g, (_, inner) => `\`${inner}\``);
}

function markdownTable(headers, rows) {
  const h = headers.map((c) => formatCompactInline(String(c ?? "")).replace(/\|/g, "\\|"));
  const sep = h.map(() => "---");
  const lines = [`| ${h.join(" | ")} |`, `| ${sep.join(" | ")} |`];
  for (const row of rows) {
    const cells = row.map((c) => formatCompactInline(String(c ?? "")).replace(/\|/g, "\\|"));
    lines.push(`| ${cells.join(" | ")} |`);
  }
  return lines.join("\n");
}

function convertBlocksToMd(blocks, guideSlug) {
  const parts = [];
  let hook = "";
  const plainParts = [];

  for (const b of blocks) {
    if (!b || typeof b !== "object") continue;
    if (b.type === "hook") {
      hook = cleanHookText(b.text);
      plainParts.push(b.text);
    } else if (b.type === "p") {
      parts.push(formatCompactInline(String(b.text || "").trim()));
      plainParts.push(String(b.text || ""));
    } else if (b.type === "warn") {
      parts.push(`> **Warning:** ${String(b.text || "").trim()}`);
      plainParts.push(`Warning: ${String(b.text || "")}`);
    } else if (b.type === "ul") {
      const items = (b.items || []).map((it) => `- ${String(it).trim()}`);
      parts.push(items.join("\n"));
      plainParts.push(...(b.items || []));
    } else if (b.type === "ol") {
      const items = (b.items || []).map((it, i) => `${i + 1}. ${String(it).trim()}`);
      parts.push(items.join("\n"));
      plainParts.push(...(b.items || []));
    } else if (b.type === "code") {
      const code = String(b.code || "").replace(/^\n+|\n+$/g, "");
      const lang = b.lang || guessLanguage(code, guideSlug);
      parts.push(`\`\`\`${lang}\n${code}\n\`\`\``);
      plainParts.push(code);
    } else if (b.type === "diagram") {
      const diag = String(b.text || "").replace(/^\n+|\n+$/g, "");
      parts.push(`\`\`\`text\n${diag}\n\`\`\``);
      plainParts.push(diag);
    } else if (b.type === "table") {
      const headers = b.headers || [];
      const rows = b.rows || [];
      parts.push(markdownTable(headers, rows));
      plainParts.push(headers.join(" "), ...rows.map((r) => r.join(" ")));
    }
  }

  return {
    answerMd: parts.filter(Boolean).join("\n\n").trim(),
    hook,
    originalPlain: plainParts.join(" "),
    flaggedElements: [],
  };
}

function convertCompactBlocksToMd(blocks, guideSlug) {
  const parts = [];
  let hook = "";
  const plainParts = [];

  for (const b of blocks) {
    if (typeof b === "string") {
      const formatted = formatCompactInline(b).trim();
      parts.push(formatted);
      plainParts.push(formatCompactInline(b));
    } else if (b && typeof b === "object") {
      if (typeof b.h === "string") {
        hook = cleanHookText(b.h);
        plainParts.push(b.h);
      } else if (Array.isArray(b.l)) {
        const items = b.l.map((it) => `- ${formatCompactInline(it).trim()}`);
        parts.push(items.join("\n"));
        plainParts.push(...b.l.map(formatCompactInline));
      } else if (typeof b.c === "string") {
        const code = b.c.replace(/^\n+|\n+$/g, "");
        const lang = b.lang || guessLanguage(code, guideSlug);
        parts.push(`\`\`\`${lang}\n${code}\n\`\`\``);
        plainParts.push(code);
      } else if (typeof b.o === "string") {
        const out = b.o.replace(/^\n+|\n+$/g, "");
        parts.push(`**Output:**\n\n\`\`\`text\n${out}\n\`\`\``);
        plainParts.push("Output:", out);
      } else if (Array.isArray(b.t) && b.t.length > 0) {
        const [headers, ...rows] = b.t;
        parts.push(markdownTable(headers, rows));
        plainParts.push(
          headers.map(formatCompactInline).join(" "),
          ...rows.map((r) => r.map(formatCompactInline).join(" "))
        );
      }
    }
  }

  return {
    answerMd: parts.filter(Boolean).join("\n\n").trim(),
    hook,
    originalPlain: plainParts.join(" "),
    flaggedElements: [],
  };
}

export function convertQuestionItem(item, guideSlug) {
  const td = createTurndown(guideSlug);
  const $q = cheerio.load(item.questionRaw, null, false);
  const questionMd = $q("*").length > 0 ? td.turndown(item.questionRaw).trim() : item.questionRaw.trim();

  let result;
  if (item.answerType === "blocks") {
    result = convertBlocksToMd(item.answerBlocks, guideSlug);
  } else if (item.answerType === "compact-blocks") {
    result = convertCompactBlocksToMd(item.answerBlocks, guideSlug);
  } else {
    const $ = cheerio.load(item.answerHtml || "", null, false);
    const flaggedElements = [];

    $("*").each((_, el) => {
      const tag = el.tagName?.toLowerCase();
      if (tag && !KNOWN_HANDLED_TAGS.has(tag)) {
        flaggedElements.push(`<${tag}>`);
      }
      if (el.attribs) {
        delete el.attribs.style;
        for (const attr of Object.keys(el.attribs)) {
          if (attr.toLowerCase().startsWith("on")) {
            delete el.attribs[attr];
          }
        }
      }
    });

    const originalPlain = $.text();

    let hook = "";
    const hookEl = $(".hook").first();
    if (hookEl.length > 0) {
      hook = cleanHookText(hookEl.text());
      hookEl.remove();
    }

    const cleanedHtml = $.html();
    const answerMd = td.turndown(cleanedHtml).trim();
    result = {
      answerMd,
      hook,
      originalPlain,
      flaggedElements: [...new Set(flaggedElements)],
    };
  }

  if (item.extraCode) {
    const code = item.extraCode.replace(/^\n+|\n+$/g, "");
    const lang = guessLanguage(code, guideSlug);
    result.answerMd = `${result.answerMd}\n\n\`\`\`${lang}\n${code}\n\`\`\``.trim();
    result.originalPlain = `${result.originalPlain} ${code}`;
  }

  return {
    question: questionMd,
    answerMd: result.answerMd,
    hook: result.hook,
    originalPlain: result.originalPlain,
    flaggedElements: result.flaggedElements,
  };
}

const mdProcessor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeStringify);

function normalizePlainText(text) {
  return String(text || "")
    .replace(/[`*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenSimilarity(a, b) {
  const normA = normalizePlainText(a);
  const normB = normalizePlainText(b);
  if (!normA && !normB) return 100;
  if (!normA || !normB) return 0;
  if (normA === normB) return 100;

  const wordsA = normA.split(" ");
  const wordsB = normB.split(" ");
  const countsB = new Map();
  for (const w of wordsB) countsB.set(w, (countsB.get(w) || 0) + 1);

  let matches = 0;
  for (const w of wordsA) {
    const c = countsB.get(w) || 0;
    if (c > 0) {
      matches += 1;
      countsB.set(w, c - 1);
    }
  }
  return Math.round(((2 * matches) / (wordsA.length + wordsB.length)) * 1000) / 10;
}

export async function verifyConvertedMarkdown(converted) {
  const rendered = await mdProcessor.process(converted.answerMd || "");
  const $ = cheerio.load(String(rendered), null, false);
  const roundTripPlain = `${$.text()} ${converted.hook || ""}`;
  const similarity = tokenSimilarity(converted.originalPlain, roundTripPlain);

  const withoutCode = (converted.answerMd || "").replace(/```[\s\S]*?```/g, "");
  const fenceCount = ((converted.answerMd || "").match(/```/g) || []).length;
  const balancedFences = fenceCount % 2 === 0;
  const rawHtmlMatch = withoutCode.match(/<(div|span|script)\b/i);

  return {
    similarity,
    needsReview: similarity < 98,
    balancedFences,
    hasRawHtml: Boolean(rawHtmlMatch),
    rawHtmlTag: rawHtmlMatch ? rawHtmlMatch[0] : null,
    diffPreview:
      similarity < 98
        ? {
            orig: normalizePlainText(converted.originalPlain).slice(0, 140),
            roundTrip: normalizePlainText(roundTripPlain).slice(0, 140),
          }
        : null,
  };
}
