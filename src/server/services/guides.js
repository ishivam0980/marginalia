import { connectDB } from "../../lib/db.js";
import { Guide, Section, Question, Cheatsheet } from "../../models/index.js";
import { GUIDE_REGISTRY } from "../../data/guide-registry.js";
import { notFound } from "../lib/errors.js";
import { serializeDoc } from "../lib/serialize.js";

const GROUP_ORDER = [...new Set(GUIDE_REGISTRY.map((g) => g.group))];

export async function listGuides({ includeDrafts = false } = {}) {
  await connectDB();

  const allGuides = await Guide.find().sort({ order: 1 }).lean();
  const sectionFilter = includeDrafts ? {} : { status: "published" };
  const questionFilter = includeDrafts ? {} : { status: "published" };

  const [sectionCounts, questionCounts] = await Promise.all([
    Section.aggregate([
      { $match: sectionFilter },
      { $group: { _id: "$guide", count: { $sum: 1 } } },
    ]),
    Question.aggregate([
      { $match: questionFilter },
      { $group: { _id: "$guide", count: { $sum: 1 } } },
    ]),
  ]);

  const secMap = new Map(sectionCounts.map((s) => [String(s._id), s.count]));
  const qMap = new Map(questionCounts.map((q) => [String(q._id), q.count]));

  const groupMap = new Map(GROUP_ORDER.map((name) => [name, []]));
  const comingSoon = [];

  for (const g of allGuides) {
    const idStr = String(g._id);
    if (g.status !== "published" && !includeDrafts) {
      comingSoon.push({
        number: g.number,
        slug: g.slug,
        title: g.title,
        group: g.group,
      });
      continue;
    }

    const item = {
      ...serializeDoc(g),
      sectionCount: secMap.get(idStr) || 0,
      questionCount: qMap.get(idStr) || 0,
    };

    if (!groupMap.has(g.group)) {
      groupMap.set(g.group, []);
    }
    groupMap.get(g.group).push(item);
  }

  const groups = [];
  for (const [name, guides] of groupMap.entries()) {
    if (guides.length > 0) {
      groups.push({ name, guides });
    }
  }

  return { groups, comingSoon };
}

export async function getGuideBySlug(slug, { includeDrafts = false } = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${slug}" not found`);
  }

  const sectionFilter = { guide: guide._id };
  if (!includeDrafts) sectionFilter.status = "published";

  const sections = await Section.find(sectionFilter).sort({ order: 1 }).lean();

  const qFilter = { guide: guide._id };
  if (!includeDrafts) qFilter.status = "published";

  const qCounts = await Question.aggregate([
    { $match: qFilter },
    { $group: { _id: "$section", count: { $sum: 1 } } },
  ]);
  const qMap = new Map(qCounts.map((q) => [String(q._id), q.count]));

  const csFilter = { guide: guide._id };
  if (!includeDrafts) csFilter.status = "published";
  const cheatsheetCount = await Cheatsheet.countDocuments(csFilter);

  return {
    ...serializeDoc(guide),
    sections: sections.map((s) => ({
      ...serializeDoc(s),
      questionCount: qMap.get(String(s._id)) || 0,
    })),
    cheatsheetCount,
  };
}
