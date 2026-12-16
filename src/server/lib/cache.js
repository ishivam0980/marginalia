import { updateTag, unstable_cache } from "next/cache";

export const CACHE_TAGS = {
  guides: "guides",
  guide: (slug) => `guide:${slug}`,
  guideQuestions: (slug) => `guide-questions:${slug}`,
  question: (id) => `question:${id}`,
  cheatsheets: (guideSlug) => `cheatsheets:${guideSlug}`,
  tags: "tags",
};

export function cached(fn, keyParts, tags, revalidate = 3600) {
  return unstable_cache(fn, keyParts, { tags, revalidate });
}

export function revalidateGuide(slug) {
  updateTag(CACHE_TAGS.guides);
  updateTag(CACHE_TAGS.guide(slug));
  updateTag(CACHE_TAGS.guideQuestions(slug));
  updateTag(CACHE_TAGS.tags);
}

export function revalidateQuestion(id, guideSlug) {
  updateTag(CACHE_TAGS.question(id));
  if (guideSlug) {
    updateTag(CACHE_TAGS.guideQuestions(guideSlug));
    updateTag(CACHE_TAGS.guide(guideSlug));
  }
  updateTag(CACHE_TAGS.tags);
}

export function revalidateCheatsheet(guideSlug) {
  updateTag(CACHE_TAGS.cheatsheets(guideSlug));
  updateTag(CACHE_TAGS.guide(guideSlug));
}

export function revalidateAllContent() {
  updateTag(CACHE_TAGS.guides);
  updateTag(CACHE_TAGS.tags);
}
