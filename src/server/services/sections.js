import { connectDB } from "../../lib/db.js";
import { Guide, Section, Question } from "../../models/index.js";
import { notFound } from "../lib/errors.js";
import { serializeDoc } from "../lib/serialize.js";

export async function listSections(guideSlug, { includeDrafts = false } = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug: guideSlug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${guideSlug}" not found`);
  }

  const filter = { guide: guide._id };
  if (!includeDrafts) filter.status = "published";

  const sections = await Section.find(filter).sort({ order: 1 }).lean();

  const qFilter = { guide: guide._id };
  if (!includeDrafts) qFilter.status = "published";

  const qCounts = await Question.aggregate([
    { $match: qFilter },
    { $group: { _id: "$section", count: { $sum: 1 } } },
  ]);
  const qMap = new Map(qCounts.map((q) => [String(q._id), q.count]));

  return sections.map((s) => ({
    ...serializeDoc(s),
    questionCount: qMap.get(String(s._id)) || 0,
  }));
}
