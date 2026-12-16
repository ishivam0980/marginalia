import { describe, it, expect } from "vitest";
import { escapeRegex, snippetFor } from "../src/server/services/search.js";

describe("search helpers", () => {
  it("escapes regex characters", () => {
    expect(new RegExp(escapeRegex("[a].*")).test("[a].*")).toBe(true);
  });

  it("generates snippet offsets around special-character queries", () => {
    const result = snippetFor("Before [a]. special text after", "[a].");
    expect(result.snippet).toContain("[a].");
    expect(result.offsets).toEqual([[7, 11]]);
  });
});
