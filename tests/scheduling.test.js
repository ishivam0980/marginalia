import { describe, it, expect } from "vitest";
import { applyRating, previewIntervals, clampEase, clampInterval } from "../src/server/services/user/scheduling.js";

describe("review scheduling", () => {
  it("applies new-card ratings", () => {
    const card = { intervalDays: 1, ease: 2.5, repetitions: 0, lapses: 0 };
    expect(applyRating(card, "again")).toMatchObject({ intervalDays: 1, lapses: 1, status: "revisit" });
    expect(applyRating(card, "hard")).toMatchObject({ intervalDays: 1, status: "learning" });
    expect(applyRating(card, "good")).toMatchObject({ intervalDays: 1, repetitions: 1, status: "learning" });
    expect(applyRating(card, "easy")).toMatchObject({ intervalDays: 4, repetitions: 1, status: "confident" });
  });

  it("applies mature-card ratings and clamps", () => {
    const card = { intervalDays: 100, ease: 2.9, repetitions: 4, lapses: 2 };
    expect(applyRating(card, "hard").intervalDays).toBe(120);
    expect(applyRating(card, "good").intervalDays).toBe(180);
    expect(applyRating(card, "easy").ease).toBe(3);
    expect(clampEase(1)).toBe(1.3);
    expect(clampEase(4)).toBe(3);
    expect(clampInterval(500)).toBe(180);
  });

  it("returns interval previews", () => {
    expect(previewIntervals({ intervalDays: 10, ease: 2.5, repetitions: 2 })).toEqual({
      again: 1,
      hard: 12,
      good: 25,
      easy: 33,
    });
  });
});
