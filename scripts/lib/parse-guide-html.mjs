import fs from "node:fs";
import vm from "node:vm";
import * as cheerio from "cheerio";

function createStubElement() {
  return {
    style: {},
    dataset: {},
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
    children: [],
  };
}

function createSandbox() {
  const store = new Map();
  const stubEl = createStubElement();
  const mm = () => ({
    matches: false,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  const win = {
    addEventListener() {},
    removeEventListener() {},
    matchMedia: mm,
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
  return {
    window: win,
    document: doc,
    localStorage: win.localStorage,
    navigator: win.navigator,
    location: win.location,
    matchMedia: mm,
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

export function stripSectionPrefix(title) {
  return String(title || "")
    .replace(/^\s*(?:\d+\.|[A-Z]\.|(?:\d+\s+(?=[A-Z])))\s*/, "")
    .trim();
}

function normalizeQuestionItem(raw) {
  if (Array.isArray(raw)) {
    return {
      questionRaw: String(raw[0] ?? ""),
      answerType: "html",
      answerHtml: String(raw[1] ?? ""),
      answerBlocks: null,
      extraCode: null,
    };
  }
  const questionRaw = String(raw.questionHtml ?? raw.question ?? raw.q ?? "");
  const extraCode = typeof raw.code === "string" && raw.code.trim() ? raw.code : null;
  if (Array.isArray(raw.answerBlocks)) {
    return {
      questionRaw,
      answerType: "blocks",
      answerHtml: "",
      answerBlocks: raw.answerBlocks,
      extraCode,
    };
  }
  const rawAnswer = raw.answerHtml ?? raw.answer ?? raw.a;
  if (Array.isArray(rawAnswer)) {
    return {
      questionRaw,
      answerType: "compact-blocks",
      answerHtml: "",
      answerBlocks: rawAnswer,
      extraCode,
    };
  }
  return {
    questionRaw,
    answerType: "html",
    answerHtml: String(rawAnswer ?? ""),
    answerBlocks: null,
    extraCode,
  };
}

function isSectionArrayWithQuestions(val) {
  return (
    Array.isArray(val) &&
    val.length > 0 &&
    val.every(
      (s) =>
        s &&
        typeof s === "object" &&
        (typeof s.title === "string" || typeof s.name === "string") &&
        (Array.isArray(s.questions) || Array.isArray(s.items))
    )
  );
}

function isSectionKeyedObject(val) {
  if (!val || typeof val !== "object" || Array.isArray(val)) return false;
  const entries = Object.values(val);
  return (
    entries.length > 0 &&
    entries.every(
      (s) =>
        s &&
        typeof s === "object" &&
        (typeof s.title === "string" || typeof s.name === "string") &&
        (Array.isArray(s.questions) || Array.isArray(s.items))
    )
  );
}

export function extractGuideFromHtml(filePath) {
  const html = fs.readFileSync(filePath, "utf8");
  const $ = cheerio.load(html);
  const titleText = $("title").first().text().trim();
  const scripts = [];
  $("script").each((_, el) => {
    if (!$(el).attr("src")) {
      const text = $(el).html();
      if (text && text.trim()) scripts.push(text);
    }
  });

  const combined = scripts.join("\n;\n").replace(/^\s*(const|let)\s+/gm, "var ");
  const sandbox = createSandbox();
  vm.createContext(sandbox);
  vm.runInContext(combined, sandbox, { timeout: 3000 });

  if (Array.isArray(sandbox.SECTIONS_META) && Array.isArray(sandbox.GUIDE_DATA)) {
    const sections = sandbox.SECTIONS_META.map((meta) => {
      const items = sandbox.GUIDE_DATA.filter((q) => q.section === meta.id);
      return {
        rawTitle: meta.title,
        title: stripSectionPrefix(meta.title),
        questions: items.map(normalizeQuestionItem),
      };
    });
    return { titleText, variableName: "SECTIONS_META+GUIDE_DATA", sections };
  }

  if (Array.isArray(sandbox.sections) && Array.isArray(sandbox.questionsData)) {
    const sections = sandbox.sections.map((meta) => {
      const items = sandbox.questionsData.filter((q) => q.section === meta.id);
      return {
        rawTitle: meta.title,
        title: stripSectionPrefix(meta.title),
        questions: items.map(normalizeQuestionItem),
      };
    });
    return { titleText, variableName: "sections+questionsData", sections };
  }

  if (
    Array.isArray(sandbox.sections) &&
    sandbox.sections.length > 0 &&
    Array.isArray(sandbox.sections[0]?.groups)
  ) {
    const groups = sandbox.sections.flatMap((s) => s.groups || []);
    const sections = groups.map((g) => ({
      rawTitle: g.title,
      title: stripSectionPrefix(g.title),
      questions: (g.questions || g.items || []).map(normalizeQuestionItem),
    }));
    return { titleText, variableName: "sections.groups", sections };
  }

  const skipKeys = new Set(Object.keys(createSandbox()));
  for (const key of Object.keys(sandbox)) {
    if (skipKeys.has(key)) continue;
    const val = sandbox[key];
    if (isSectionArrayWithQuestions(val)) {
      const sections = val.map((s) => ({
        rawTitle: s.title ?? s.name,
        title: stripSectionPrefix(s.title ?? s.name),
        questions: (s.questions ?? s.items).map(normalizeQuestionItem),
      }));
      return { titleText, variableName: key, sections };
    }
    if (isSectionKeyedObject(val)) {
      const sections = Object.values(val).map((s) => ({
        rawTitle: s.title ?? s.name,
        title: stripSectionPrefix(s.title ?? s.name),
        questions: (s.questions ?? s.items).map(normalizeQuestionItem),
      }));
      return { titleText, variableName: key, sections };
    }
  }

  throw new Error(`Could not locate guide data in ${filePath}`);
}
