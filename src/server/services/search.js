import { connectDB } from "../../lib/db.js";
import { Guide, Section, Question, Cheatsheet, Tag } from "../../models/index.js";
import { GUIDE_REGISTRY } from "../../data/guide-registry.js";
import { notFound } from "../lib/errors.js";
import { parsePagination, buildPaginationMeta } from "../lib/pagination.js";
import { cached, CACHE_TAGS } from "../lib/cache.js";

export function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripMarkdown(md) {
  return String(md || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]+)\]\(.*?\)/g, "$1")
    .replace(/[#*_~>|]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function snippetFor(text, query) {
  const plain = stripMarkdown(text);
  if (!plain) return { snippet: "", offsets: [] };
  if (!query) return {
    snippet: plain.length > 160 ? `${plain.slice(0, 157)}...` : plain,
    offsets: [],
  };
  const lower = plain.toLowerCase();
  const index = lower.indexOf(query.toLowerCase());
  const start = index >= 0 ? Math.max(0, index - 50) : 0;
  const end = Math.min(plain.length, start + 160);
  const prefix = start > 0 ? "..." : "";
  const body = plain.slice(start, end);
  const suffix = end < plain.length ? "..." : "";
  const localIndex = index >= start && index < end ? prefix.length + index - start : -1;
  return {
    snippet: `${prefix}${body}${suffix}`,
    offsets: localIndex >= 0 ? [[localIndex, localIndex + query.length]] : [],
  };
}

function matchedFields(doc, query) {
  if (!query) return [];
  const lower = query.toLowerCase();
  const fields = [];
  if ((doc.question || doc.title || "").toLowerCase().includes(lower)) fields.push(doc.question ? "question" : "title");
  if ((doc.answerMd || doc.bodyMd || "").toLowerCase().includes(lower)) fields.push(doc.answerMd ? "answerMd" : "bodyMd");
  if ((doc.tags || []).some((tag) => tag.toLowerCase().includes(lower))) fields.push("tags");
  return fields;
}

export async function searchQuestions({
  q = "",
  guideSlug,
  sectionSlug,
  difficulty,
  tag,
  tags,
  page,
  limit,
} = {}) {
  await connectDB();
  const pag = parsePagination({ page, limit });
  const baseFilter = { status: "published" };

  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug, status: "published" }).lean();
    if (!guide) throw notFound(`Guide "${guideSlug}" not found`);
    baseFilter.guide = guide._id;
  } else {
    const published = await Guide.find({ status: "published" }).select("_id").lean();
    baseFilter.guide = { $in: published.map((item) => item._id) };
  }
  if (sectionSlug) {
    const section = await Section.findOne({ guide: baseFilter.guide, slug: sectionSlug, status: "published" }).lean();
    if (!section) throw notFound(`Section "${sectionSlug}" not found`);
    baseFilter.section = section._id;
  }
  if (difficulty) baseFilter.difficulty = difficulty;
  const selectedTags = tags?.length ? tags : tag ? [tag] : [];
  if (selectedTags.length) baseFilter.tags = { $all: selectedTags };

  let combined = [];
  if (q) {
    const textHits = await Question.find(
      { ...baseFilter, $text: { $search: q } },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } }).limit(100).lean();
    combined = textHits;
    if (textHits.length < 5) {
      const regex = new RegExp(escapeRegex(q), "i");
      const seen = new Set(textHits.map((item) => String(item._id)));
      const regexHits = await Question.find({
        ...baseFilter,
        $or: [{ question: regex }, { answerMd: regex }, { hook: regex }, { tags: regex }],
      }).limit(100).lean();
      for (const hit of regexHits) {
        if (!seen.has(String(hit._id))) {
          seen.add(String(hit._id));
          combined.push(hit);
        }
      }
    }
  } else {
    combined = await Question.find(baseFilter).lean();
    const sections = await Section.find({ _id: { $in: [...new Set(combined.map((item) => item.section))] } }).lean();
    const sectionMap = new Map(sections.map((item) => [String(item._id), item.order]));
    combined.sort((a, b) => {
      const sectionDiff = (sectionMap.get(String(a.section)) || 0) - (sectionMap.get(String(b.section)) || 0);
      return sectionDiff || a.order - b.order;
    });
  }

  const total = combined.length;
  const sliced = combined.slice(pag.skip, pag.skip + pag.limit);
  const guideIds = [...new Set(sliced.map((item) => item.guide))];
  const sectionIds = [...new Set(sliced.map((item) => item.section))];
  const [guides, sections] = await Promise.all([
    Guide.find({ _id: { $in: guideIds } }).select("slug title").lean(),
    Section.find({ _id: { $in: sectionIds } }).select("slug title").lean(),
  ]);
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sections.map((item) => [String(item._id), item]));
  const data = sliced.map((doc) => {
    const guide = guideMap.get(String(doc.guide));
    const section = sectionMap.get(String(doc.section));
    const matched = matchedFields(doc, q);
    const resultSnippet = snippetFor(doc.answerMd || doc.question, q);
    return {
      type: "question",
      id: String(doc._id),
      title: doc.question,
      question: doc.question,
      answerMd: doc.answerMd || "",
      snippet: resultSnippet.snippet,
      offsets: resultSnippet.offsets,
      guide: guide ? { slug: guide.slug, title: guide.title } : null,
      section: section ? { slug: section.slug, title: section.title } : null,
      sectionTitle: section?.title || null,
      difficulty: doc.difficulty,
      tags: doc.tags || [],
      href: guide && section ? `/guides/${guide.slug}/${section.slug}?q=${doc._id}` : `/search?q=${encodeURIComponent(q)}`,
      matchedFields: matched,
    };
  });
  return { data, meta: buildPaginationMeta({ page: pag.page, limit: pag.limit, total }) };
}

export async function searchCheatsheets({ q = "", guideSlug, limit = 20 } = {}) {
  await connectDB();
  const pag = parsePagination({ page: 1, limit });
  const baseFilter = { status: "published" };
  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug, status: "published" }).lean();
    if (!guide) throw notFound(`Guide "${guideSlug}" not found`);
    baseFilter.guide = guide._id;
  }
  let combined = [];
  if (q) {
    combined = await Cheatsheet.find(
      { ...baseFilter, $text: { $search: q } },
      { score: { $meta: "textScore" } }
    ).sort({ score: { $meta: "textScore" } }).limit(pag.limit).lean();
    if (combined.length < 5) {
      const regex = new RegExp(escapeRegex(q), "i");
      const seen = new Set(combined.map((item) => String(item._id)));
      const hits = await Cheatsheet.find({ ...baseFilter, $or: [{ title: regex }, { bodyMd: regex }, { tags: regex }] }).limit(pag.limit).lean();
      for (const hit of hits) {
        if (!seen.has(String(hit._id))) combined.push(hit);
      }
    }
  } else {
    combined = await Cheatsheet.find(baseFilter).sort({ order: 1 }).limit(pag.limit).lean();
  }
  const guides = await Guide.find({ _id: { $in: combined.map((item) => item.guide) } }).lean();
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  return combined.slice(0, pag.limit).map((item) => {
    const guide = guideMap.get(String(item.guide));
    const text = `${item.title} ${stripMarkdown(item.bodyMd)}`;
    const resultSnippet = snippetFor(text, q);
    return {
      type: "cheatsheet",
      id: String(item._id),
      slug: item.slug,
      title: item.title,
      snippet: resultSnippet.snippet,
      offsets: resultSnippet.offsets,
      guide: guide ? { slug: guide.slug, title: guide.title } : null,
      section: null,
      difficulty: null,
      tags: item.tags || [],
      href: guide ? `/guides/${guide.slug}/cheatsheets/${item.slug}` : "/cheatsheets",
      matchedFields: matchedFields(item, q),
    };
  });
}

export async function searchAll({ q = "", filters = {}, limit = 20 } = {}) {
  await connectDB();
  const questionResult = filters.type === "cheatsheets"
    ? { data: [], meta: { total: 0 } }
    : await searchQuestions({
        q,
        guideSlug: filters.guide,
        sectionSlug: filters.section,
        difficulty: filters.difficulty,
        tags: filters.tags,
        page: filters.page,
        limit,
      });
  const cheatsheets = filters.type === "questions"
    ? []
    : await searchCheatsheets({ q, guideSlug: filters.guide, limit });
  const guides = !q || filters.type === "cheatsheets" || filters.type === "questions"
    ? []
    : GUIDE_REGISTRY.filter((guide) =>
        `${guide.title} ${guide.group}`.toLowerCase().includes(q.toLowerCase())
      ).slice(0, limit).map((guide) => ({
        type: "guide",
        id: guide.slug,
        slug: guide.slug,
        title: guide.title,
        snippet: guide.group,
        offsets: snippetFor(guide.title, q).offsets,
        guide: { slug: guide.slug, title: guide.title },
        section: null,
        difficulty: null,
        tags: [],
        href: `/guides/${guide.slug}`,
        matchedFields: ["title"],
      }));
  return {
    questions: questionResult.data,
    cheatsheets,
    guides,
    meta: questionResult.meta,
  };
}

async function getSearchFacetsUncached(guideSlug) {
  await connectDB();
  let guideId = null;
  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug, status: "published" }).lean();
    if (!guide) throw notFound(`Guide "${guideSlug}" not found`);
    guideId = guide._id;
  }
  const [tags, sections] = await Promise.all([
    Tag.find().sort({ name: 1 }).lean(),
    Section.find({
      ...(guideId ? { guide: guideId } : {}),
      status: "published",
    }).sort({ order: 1 }).lean(),
  ]);
  const tagRows = await Question.aggregate([
    { $match: { status: "published", ...(guideId ? { guide: guideId } : {}) } },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
  ]);
  const tagCounts = new Map(tagRows.map((item) => [item._id, item.count]));
  return {
    tags: tags.map((tag) => ({ name: tag.name, slug: tag.slug, count: tagCounts.get(tag.name) || 0 })),
    sections: sections.map((section) => ({
      id: String(section._id),
      slug: section.slug,
      title: section.title,
      guide: String(section.guide),
    })),
  };
}

export async function getSearchFacets(guideSlug) {
  const facetsCache = cached(
    async () => getSearchFacetsUncached(guideSlug),
    ["search-facets", guideSlug || "all"],
    [CACHE_TAGS.guides, CACHE_TAGS.tags],
    300
  );
  return facetsCache();
}
