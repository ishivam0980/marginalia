import { describe, it, expect } from "vitest";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import { markdownSanitizeSchema } from "../src/lib/markdown-safety.js";

describe("shared markdown sanitization", () => {
  it("removes script and onclick HTML", async () => {
    const output = await unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype, { allowDangerousHtml: false })
      .use(rehypeSanitize, markdownSanitizeSchema)
      .use(rehypeStringify)
      .process("<script>alert(1)</script><p onclick=\"alert(1)\">safe</p>");
    const html = String(output);
    expect(html).not.toContain("<script");
    expect(html).not.toContain("onclick");
  });

  it("keeps code language classes and tables", async () => {
    const output = await unified()
      .use(remarkParse)
      .use(remarkGfm)
      .use(remarkRehype)
      .use(rehypeSanitize, markdownSanitizeSchema)
      .use(rehypeStringify)
      .process("```js\nconst x = 1;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |");
    const html = String(output);
    expect(html).toContain("language-js");
    expect(html).toContain("<table>");
  });
});
