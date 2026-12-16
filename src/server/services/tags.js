import { connectDB } from "../../lib/db.js";
import { Guide, Question } from "../../models/index.js";
import { notFound } from "../lib/errors.js";

export async function listTags({ guideSlug, includeDrafts = false } = {}) {
  await connectDB();

  const match = {};
  if (!includeDrafts) {
    match.status = "published";
  }

  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug }).lean();
    if (!guide || (!includeDrafts && guide.status !== "published")) {
      throw notFound(`Guide "${guideSlug}" not found`);
    }
    match.guide = guide._id;
  } else if (!includeDrafts) {
    const pubGuides = await Guide.find({ status: "published" }).select("_id").lean();
    match.guide = { $in: pubGuides.map((g) => g._id) };
  }

  const results = await Question.aggregate([
    { $match: match },
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
    { $sort: { count: -1, _id: 1 } },
    { $project: { _id: 0, name: "$_id", count: 1 } },
  ]);

  return results;
}
