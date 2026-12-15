import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import * as cheerio from "cheerio";
import { GUIDE_REGISTRY } from "../src/data/guide-registry.js";

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, "content-source");
const DOCS_DIR = path.join(ROOT, "docs");

const FILENAME_HINTS = {
  "ai-llms-genai.html": { number: 25, confidence: "high" },
  "aws.html": { number: 17, confidence: "high" },
  "backend 1.html": { number: 10, confidence: "uncertain" },
  "backend2.html": { number: 11, confidence: "uncertain" },
  "cn.html": { number: 21, confidence: "high" },
  "dbms.html": { number: 22, confidence: "high" },
  "docker,cloud basics, cicd basics.html": { number: 16, confidence: "high" },
  "git.html": { number: 15, confidence: "high" },
  "hr.html": { number: 28, confidence: "high" },
  "html-css-dom-browser-fundamentals.html": { number: 3, confidence: "high" },
  "js.html": { number: 1, confidence: "high" },
  "microservices, messaging, distributed services.html": { number: 14, confidence: "high" },
  "mongodb.html": { number: 13, confidence: "high" },
  "nextjs and rendering strategies.html": { number: 5, confidence: "high" },
  "oops.html": { number: 19, confidence: "high" },
  "os.html": { number: 20, confidence: "high" },
  "postgresql.html": { number: 12, confidence: "high" },
  "react.html": { number: 4, confidence: "high" },
  "typescript.html": { number: 2, confidence: "high" },
};

function createStubElement() {
  return {
    style: {},
    classList: { add() {}, remove() {}, toggle() {}, contains: () => false },
    setAttribute() {},
    getAttribute: () => null,
    appendChild() {},
    append() {},
    prepend() {},
    after() {},
    before() {},
    replaceWith() {},
    remove() {},
    removeChild() {},
    addEventListener() {},
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    closest: () => null,
    matches: () => false,
    focus() {},
    blur() {},
    click() {},
    innerHTML: "",
    textContent: "",
    innerText: "",
    dataset: {},
    children: [],
  };
}

function createSandbox() {
  const store = new Map();
  const stubEl = createStubElement();
  const doc = {
    getElementById: () => createStubElement(),
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => createStubElement(),
    createTextNode: () => ({}),
    addEventListener() {},
    removeEventListener() {},
    body: stubEl,
    documentElement: stubEl,
    head: stubEl,
  };
  const win = {
    addEventListener() {},
    removeEventListener() {},
    matchMedia: () => ({
      matches: false,
      addListener() {},
      removeListener() {},
      addEventListener() {},
      removeEventListener() {},
    }),
    localStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: (k) => store.delete(k),
      clear: () => store.clear(),
    },
    location: { href: "", hash: "", search: "", pathname: "/" },
    navigator: { userAgent: "node" },
    scrollTo() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
  };
  return {
    window: win,
    document: doc,
    localStorage: win.localStorage,
    navigator: win.navigator,
    location: win.location,
    matchMedia: win.matchMedia,
    requestAnimationFrame: win.requestAnimationFrame,
    cancelAnimationFrame: win.cancelAnimationFrame,
    setTimeout: () => 0,
    clearTimeout() {},
    setInterval: () => 0,
    clearInterval() {},
    console: { log() {}, warn() {}, error() {} },
    alert() {},
    confirm: () => false,
    prompt: () => null,
  };
}

function isGuideDataObject(val) {
  if (!val || typeof val !== "object") return false;
  const entries = Array.isArray(val) ? val : Object.values(val);
  if (entries.length === 0) return false;
  return entries.every(
    (sec) =>
      sec &&
      typeof sec === "object" &&
      (typeof sec.title === "string" || typeof sec.name === "string") &&
      (Array.isArray(sec.questions) || Array.isArray(sec.items))
  );
}

function extractDataFromScripts(scripts) {
  const combined = scripts.join("\n;\n");
  const transformed = combined.replace(/^(const|let)\s+/gm, "var ");
  const sandbox = createSandbox();
  vm.createContext(sandbox);
  vm.runInContext(transformed, sandbox, { timeout: 2000 });

  const skipKeys = new Set([
    "window",
    "document",
    "localStorage",
    "navigator",
    "location",
    "matchMedia",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "setTimeout",
    "clearTimeout",
    "setInterval",
    "clearInterval",
    "console",
    "alert",
    "confirm",
    "prompt",
  ]);

  for (const key of Object.keys(sandbox)) {
    if (skipKeys.has(key)) continue;
    if (isGuideDataObject(sandbox[key])) {
      return { variableName: key, data: sandbox[key] };
    }
  }
  return null;
}

function matchGuide(filename, titleText) {
  const hint = FILENAME_HINTS[filename];
  if (hint) {
    const guide = GUIDE_REGISTRY.find((g) => g.number === hint.number);
    if (guide) {
      return {
        number: guide.number,
        slug: guide.slug,
        title: guide.title,
        confidence: hint.confidence,
      };
    }
  }
  const norm = `${filename} ${titleText}`.toLowerCase();
  for (const g of GUIDE_REGISTRY) {
    if (norm.includes(g.title.toLowerCase())) {
      return { number: g.number, slug: g.slug, title: g.title, confidence: "high" };
    }
  }
  return { number: null, slug: null, title: null, confidence: "unmatched" };
}

function analyzeFile(filename) {
  const filePath = path.join(SOURCE_DIR, filename);
  const html = fs.readFileSync(filePath, "utf8");
  const $ = cheerio.load(html);
  const titleText = $("title").first().text().trim();
  const scripts = [];
  $("script").each((_, el) => {
    const src = $(el).attr("src");
    if (!src) {
      const text = $(el).html();
      if (text && text.trim()) scripts.push(text);
    }
  });

  const matchedGuide = matchGuide(filename, titleText);
  const anomalies = [];

  if (matchedGuide.confidence === "uncertain") {
    anomalies.push(`Uncertain guide match for "${filename}" (guessed #${matchedGuide.number} ${matchedGuide.title})`);
  } else if (matchedGuide.confidence === "unmatched") {
    anomalies.push(`Unmatched file "${filename}"`);
  }

  let extracted = null;
  try {
    extracted = extractDataFromScripts(scripts);
  } catch (err) {
    anomalies.push(`Script execution error: ${err.message}`);
  }

  if (!extracted) {
    anomalies.push("Could not locate guide data object in inline scripts");
    return {
      filename,
      titleText,
      matchedGuide,
      variableName: null,
      sectionCount: 0,
      sections: [],
      totalQuestions: 0,
      analysis: null,
      anomalies,
    };
  }

  const { variableName, data } = extracted;
  const isArrayRoot = Array.isArray(data);
  if (isArrayRoot) {
    anomalies.push("Root data is an Array of sections (instead of keyed Object)");
  }
  const sectionEntries = isArrayRoot
    ? data.map((sec, idx) => [String(idx), sec])
    : Object.entries(data);
  const sections = [];
  const tagHistogram = {};
  let hookCount = 0;
  let preCodeCount = 0;
  let tableCount = 0;
  let imageCount = 0;
  let linkCount = 0;
  let inlineStyleCount = 0;
  let inlineEventCount = 0;
  let nestedListCount = 0;
  let htmlEntityCount = 0;
  let totalAnswerLength = 0;
  let maxAnswerLength = 0;
  let emptyQuestions = 0;
  let emptyAnswers = 0;
  let emptySections = 0;
  const seenQuestions = new Set();
  const duplicateQuestions = [];
  const questionKeySets = new Set();
  const sectionKeySets = new Set();

  if (sectionEntries.length !== 4) {
    anomalies.push(`Section count is ${sectionEntries.length} (expected 4)`);
  }

  for (const [key, sec] of sectionEntries) {
    sectionKeySets.add(Object.keys(sec).sort().join(","));
    const secTitle = typeof sec.title === "string" ? sec.title : sec.name;
    const secQuestions = Array.isArray(sec.questions) ? sec.questions : sec.items;
    const qCount = secQuestions.length;
    if (qCount === 0) {
      emptySections += 1;
      anomalies.push(`Empty section "${secTitle}"`);
    }
    sections.push({ key, title: secTitle, questionCount: qCount });

    for (const q of secQuestions) {
      questionKeySets.add(Object.keys(q).sort().join(","));
      const rawQ = typeof q.question === "string" ? q.question : q.q;
      const rawA = typeof q.answer === "string" ? q.answer : q.a;
      const qText = typeof rawQ === "string" ? rawQ.trim() : "";
      const aHtml = typeof rawA === "string" ? rawA : "";

      if (!qText) emptyQuestions += 1;
      if (!aHtml.trim()) emptyAnswers += 1;

      if (qText) {
        if (seenQuestions.has(qText)) {
          duplicateQuestions.push(qText.slice(0, 80));
        }
        seenQuestions.add(qText);
      }

      totalAnswerLength += aHtml.length;
      if (aHtml.length > maxAnswerLength) maxAnswerLength = aHtml.length;
      if (/&[a-zA-Z0-9#]+;/.test(aHtml)) htmlEntityCount += 1;

      const $a = cheerio.load(aHtml, null, false);
      $a("*").each((_, el) => {
        const tag = el.tagName?.toLowerCase();
        if (tag) {
          tagHistogram[tag] = (tagHistogram[tag] || 0) + 1;
        }
        if (el.attribs) {
          if (el.attribs.style) inlineStyleCount += 1;
          for (const attr of Object.keys(el.attribs)) {
            if (attr.toLowerCase().startsWith("on")) {
              inlineEventCount += 1;
            }
          }
        }
      });

      if ($a("div.hook").length > 0) hookCount += 1;
      if ($a("pre > code").length > 0) preCodeCount += 1;
      if ($a("table").length > 0) tableCount += 1;
      if ($a("img").length > 0) imageCount += 1;
      if ($a("a").length > 0) linkCount += 1;
      if ($a("ul ul, ul ol, ol ul, ol ol").length > 0) nestedListCount += 1;
    }
  }

  const totalQuestions = sections.reduce((sum, s) => sum + s.questionCount, 0);
  if (sectionKeySets.size > 1 || (sectionKeySets.size === 1 && !sectionKeySets.has("questions,title"))) {
    anomalies.push(`Non-standard section keys: ${[...sectionKeySets].join(" | ")}`);
  }
  if (questionKeySets.size > 1 || (questionKeySets.size === 1 && !questionKeySets.has("answer,question"))) {
    anomalies.push(`Non-standard question keys: ${[...questionKeySets].join(" | ")}`);
  }
  if (emptyQuestions > 0) anomalies.push(`${emptyQuestions} empty/missing question(s)`);
  if (emptyAnswers > 0) anomalies.push(`${emptyAnswers} empty/missing answer(s)`);
  if (duplicateQuestions.length > 0) {
    anomalies.push(`${duplicateQuestions.length} duplicate question(s)`);
  }
  if (inlineEventCount > 0) anomalies.push(`${inlineEventCount} inline event handler(s)`);

  return {
    filename,
    titleText,
    matchedGuide,
    variableName,
    sectionCount: sections.length,
    sections,
    totalQuestions,
    analysis: {
      tagHistogram,
      hookCount,
      preCodeCount,
      tableCount,
      imageCount,
      linkCount,
      inlineStyleCount,
      inlineEventCount,
      nestedListCount,
      htmlEntityCount,
      avgAnswerLength: totalQuestions > 0 ? Math.round(totalAnswerLength / totalQuestions) : 0,
      maxAnswerLength,
      emptyQuestions,
      emptyAnswers,
      emptySections,
      duplicateQuestions,
    },
    anomalies,
  };
}

function buildMarkdownReport(results, missingGuides) {
  const lines = [
    "# Content Audit Report",
    "",
    `Generated: ${new Date().toISOString()}`,
    `Files audited: ${results.length}`,
    "",
    "## Summary Table",
    "",
    "| File | Matched Guide | Confidence | Var | Sections | Questions | Anomalies |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];

  for (const r of results) {
    const guideLabel = r.matchedGuide.number
      ? `#${r.matchedGuide.number} ${r.matchedGuide.title}`
      : "Unmatched";
    lines.push(
      `| ${r.filename} | ${guideLabel} | ${r.matchedGuide.confidence} | ${r.variableName || "-"} | ${r.sectionCount} | ${r.totalQuestions} | ${r.anomalies.length} |`
    );
  }

  lines.push("", "## Anomalies", "");
  const allAnomalies = results.flatMap((r) => r.anomalies.map((a) => `- **${r.filename}**: ${a}`));
  if (allAnomalies.length === 0) {
    lines.push("None.");
  } else {
    lines.push(...allAnomalies);
  }

  lines.push("", "## Registry Guides Without a Matching File", "");
  if (missingGuides.length === 0) {
    lines.push("All 29 guides matched.");
  } else {
    for (const g of missingGuides) {
      lines.push(`- #${g.number} ${g.title} (\`${g.slug}\`, ${g.group})`);
    }
  }

  lines.push("", "## Per-File Details", "");
  for (const r of results) {
    lines.push(`### ${r.filename}`);
    lines.push(`- **Title**: ${r.titleText || "-"}`);
    lines.push(`- **Variable**: ${r.variableName || "-"}`);
    lines.push(`- **Sections (${r.sectionCount})**:`);
    for (const s of r.sections) {
      lines.push(`  - ${s.title} (${s.questionCount} questions)`);
    }
    if (r.analysis) {
      lines.push(
        `- **Patterns**: hooks=${r.analysis.hookCount}, pre>code=${r.analysis.preCodeCount}, tables=${r.analysis.tableCount}, images=${r.analysis.imageCount}, links=${r.analysis.linkCount}, nestedLists=${r.analysis.nestedListCount}, inlineStyles=${r.analysis.inlineStyleCount}, htmlEntities=${r.analysis.htmlEntityCount}`
      );
      lines.push(
        `- **Answer length**: avg=${r.analysis.avgAnswerLength} chars, max=${r.analysis.maxAnswerLength} chars`
      );
      const topTags = Object.entries(r.analysis.tagHistogram)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([t, c]) => `${t}:${c}`)
        .join(", ");
      lines.push(`- **Top tags**: ${topTags}`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

function main() {
  if (!fs.existsSync(SOURCE_DIR)) {
    console.error("content-source/ directory not found.");
    process.exit(1);
  }
  if (!fs.existsSync(DOCS_DIR)) {
    fs.mkdirSync(DOCS_DIR, { recursive: true });
  }

  const files = fs
    .readdirSync(SOURCE_DIR)
    .filter((f) => f.toLowerCase().endsWith(".html"))
    .sort();

  const results = files.map(analyzeFile);
  const matchedNumbers = new Set(
    results.map((r) => r.matchedGuide.number).filter((n) => n !== null)
  );
  const missingGuides = GUIDE_REGISTRY.filter((g) => !matchedNumbers.has(g.number));

  const jsonOut = {
    generatedAt: new Date().toISOString(),
    fileCount: results.length,
    totalQuestions: results.reduce((sum, r) => sum + r.totalQuestions, 0),
    results,
    missingGuides,
  };

  fs.writeFileSync(path.join(DOCS_DIR, "content-audit.json"), JSON.stringify(jsonOut, null, 2));
  fs.writeFileSync(path.join(DOCS_DIR, "content-audit.md"), buildMarkdownReport(results, missingGuides));

  console.log(`Audited ${results.length} files, ${jsonOut.totalQuestions} total questions.`);
  console.log(`Missing registry guides: ${missingGuides.length}`);
  console.log("Wrote docs/content-audit.json and docs/content-audit.md");
}

main();
