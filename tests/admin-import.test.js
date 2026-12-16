import { describe, it, expect } from "vitest";
import { adminImportSchema } from "../src/server/validators/admin-import.js";

describe("admin import schema", () => {
  it("accepts a valid file", () => {
    const result = adminImportSchema.safeParse({
      guides: [],
      sections: [{ guideSlug: "javascript-core", slug: "core", title: "Core" }],
      questions: [],
      cheatsheets: [],
    });
    expect(result.success).toBe(true);
  });

  it("rejects oversized fields", () => {
    const result = adminImportSchema.safeParse({
      questions: [{ guideSlug: "javascript-core", sectionSlug: "core", question: "x".repeat(10001) }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects unknown guide slug only through admin service validation", () => {
    const result = adminImportSchema.safeParse({
      sections: [{ guideSlug: "unknown-guide", slug: "core", title: "Core" }],
    });
    expect(result.success).toBe(true);
  });
});
