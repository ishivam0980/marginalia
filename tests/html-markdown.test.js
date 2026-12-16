import { describe, it, expect } from "vitest";
import { convertQuestionItem, cleanHookText } from "../scripts/lib/html-to-md.mjs";

describe("HTML to Markdown", () => {
  it("preserves code indentation and hook extraction", () => {
    const result = convertQuestionItem({
      questionRaw: "Test",
      answerType: "blocks",
      answerBlocks: [
        { type: "code", code: "function x() {\n  return 1;\n}", lang: "js" },
        { type: "hook", text: "Memory hook: use the call stack" },
      ],
    }, "javascript-core");
    expect(result.answerMd).toContain("function x()");
    expect(result.answerMd).toContain("  return 1;");
    expect(result.hook).toBe("use the call stack");
  });

  it("keeps lists, tables and inline code", () => {
    const result = convertQuestionItem({
      questionRaw: "Test",
      answerType: "blocks",
      answerBlocks: [
        { type: "ul", items: ["one", "two"] },
        { type: "table", headers: ["Name", "Value"], rows: [["x", "1"]] },
        { type: "p", text: "Use «token»" },
      ],
    }, "javascript-core");
    expect(result.answerMd).toContain("- one");
    expect(result.answerMd).toContain("| Name | Value |");
    expect(result.answerMd).toContain("`token`");
  });

  it("cleans hook prefix", () => {
    expect(cleanHookText("💡 Hook: remember this")).toBe("remember this");
  });
});
