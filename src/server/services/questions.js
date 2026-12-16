import mongoose from "mongoose";
import { connectDB } from "../../lib/db.js";
import { Guide, Section, Question } from "../../models/index.js";
import { notFound } from "../lib/errors.js";
import { serializeDoc } from "../lib/serialize.js";
import { parsePagination, buildPaginationMeta } from "../lib/pagination.js";

export async function listQuestions({
  guideSlug,
  sectionSlug,
  difficulty,
  tag,
  page,
  limit,
  includeDrafts = false,
} = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug: guideSlug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${guideSlug}" not found`);
  }

  const sectionFilter = { guide: guide._id };
  if (!includeDrafts) sectionFilter.status = "published";
  if (sectionSlug) sectionFilter.slug = sectionSlug;

  const sections = await Section.find(sectionFilter).sort({ order: 1 }).lean();
  if (sectionSlug && sections.length === 0) {
    throw notFound(`Section "${sectionSlug}" not found`);
  }

  const sectionMap = new Map(sections.map((s) => [String(s._id), serializeDoc(s)]));
  const sectionIds = sections.map((s) => s._id);

  const qFilter = {
    guide: guide._id,
    section: { $in: sectionIds },
  };
  if (!includeDrafts) qFilter.status = "published";
  if (difficulty) qFilter.difficulty = difficulty;
  if (tag) qFilter.tags = tag;

  const pag = parsePagination({ page, limit });

  const [total, allMatching] = await Promise.all([
    Question.countDocuments(qFilter),
    Question.find(qFilter).lean(),
  ]);

  const secOrderMap = new Map(sections.map((s) => [String(s._id), s.order]));
  allMatching.sort((a, b) => {
    const secDiff = (secOrderMap.get(String(a.section)) || 0) - (secOrderMap.get(String(b.section)) || 0);
    if (secDiff !== 0) return secDiff;
    return a.order - b.order;
  });

  const sliced = allMatching.slice(pag.skip, pag.skip + pag.limit);

  const items = sliced.map((q) => {
    const serialized = serializeDoc(q);
    const sec = sectionMap.get(String(q.section));
    return {
      ...serialized,
      section: sec ? { id: sec.id, slug: sec.slug, title: sec.title, order: sec.order } : null,
    };
  });

  return {
    data: items,
    meta: buildPaginationMeta({ page: pag.page, limit: pag.limit, total }),
  };
}

export async function getQuestionById(id, { includeDrafts = false } = {}) {
  await connectDB();

  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw notFound("Question not found");
  }

  const question = await Question.findById(id).lean();
  if (!question || (!includeDrafts && question.status !== "published")) {
    throw notFound("Question not found");
  }

  const [guide, section] = await Promise.all([
    Guide.findById(question.guide).lean(),
    Section.findById(question.section).lean(),
  ]);

  if (
    !guide ||
    !section ||
    (!includeDrafts && (guide.status !== "published" || section.status !== "published"))
  ) {
    throw notFound("Question not found");
  }

  const siblingFilter = { section: section._id };
  if (!includeDrafts) siblingFilter.status = "published";

  const [prevDoc, nextDoc] = await Promise.all([
    Question.findOne({ ...siblingFilter, order: { $lt: question.order } })
      .sort({ order: -1 })
      .select("_id")
      .lean(),
    Question.findOne({ ...siblingFilter, order: { $gt: question.order } })
      .sort({ order: 1 })
      .select("_id")
      .lean(),
  ]);

  return {
    ...serializeDoc(question),
    guide: { id: String(guide._id), slug: guide.slug, title: guide.title, number: guide.number },
    section: { id: String(section._id), slug: section.slug, title: section.title, order: section.order },
    prevId: prevDoc ? String(prevDoc._id) : null,
    nextId: nextDoc ? String(nextDoc._id) : null,
  };
}

export async function getSectionQuestions(guideSlug, sectionSlug, { includeDrafts = false } = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug: guideSlug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${guideSlug}" not found`);
  }

  const section = await Section.findOne({ guide: guide._id, slug: sectionSlug }).lean();
  if (!section || (!includeDrafts && section.status !== "published")) {
    throw notFound(`Section "${sectionSlug}" not found`);
  }

  const qFilter = { guide: guide._id, section: section._id };
  if (!includeDrafts) qFilter.status = "published";

  const questions = await Question.find(qFilter).sort({ order: 1 }).lean();

  return {
    guide: serializeDoc(guide),
    section: serializeDoc(section),
    questions: questions.map(serializeDoc),
  };
}
