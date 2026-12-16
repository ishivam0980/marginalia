import { connectDB } from "@/lib/db";
import { Tag, Question, Cheatsheet, Guide, Section } from "@/models";

export async function listAdminTags() {
  await connectDB();
  const tags = await Tag.find().sort({ name: 1 }).lean();
  const counts = await Question.aggregate([
    { $unwind: "$tags" },
    { $group: { _id: "$tags", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((item) => [item._id, item.count]));
  return tags.map((tag) => ({
    id: String(tag._id),
    name: tag.name,
    slug: tag.slug,
    count: countMap.get(tag.name) || 0,
  }));
}

export async function renameTag(tagId, name) {
  await connectDB();
  const tag = await Tag.findById(tagId);
  if (!tag) throw new Error("Tag not found");
  const oldName = tag.name;
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  await Tag.findByIdAndUpdate(tagId, { $set: { name, slug } });
  await Question.updateMany({ tags: oldName }, [
    { $set: { tags: { $map: { input: "$tags", as: "tag", in: { $cond: [{ $eq: ["$$tag", oldName] }, name, "$$tag"] } } } } },
  ]);
}

export async function mergeTags(sourceId, targetId) {
  await connectDB();
  const [source, target] = await Promise.all([Tag.findById(sourceId), Tag.findById(targetId)]);
  if (!source || !target) throw new Error("Tag not found");
  await Question.updateMany({ tags: source.name }, [
    { $set: { tags: { $setUnion: [{ $map: { input: "$tags", as: "tag", in: { $cond: [{ $eq: ["$$tag", source.name] }, target.name, "$$tag"] } } }, []] } } },
  ]);
  await Tag.deleteOne({ _id: sourceId });
}

export async function deleteTag(tagId) {
  await connectDB();
  const tag = await Tag.findById(tagId);
  if (!tag) throw new Error("Tag not found");
  await Question.updateMany({ tags: tag.name }, { $pull: { tags: tag.name } });
  await Tag.deleteOne({ _id: tagId });
}

export async function createCheatsheet(guideId, values) {
  await connectDB();
  const guide = await Guide.findById(guideId);
  if (!guide) throw new Error("Guide not found");
  const last = await Cheatsheet.findOne({ guide: guideId }).sort({ order: -1 }).lean();
  return Cheatsheet.create({
    guide: guideId,
    slug: values.slug,
    title: values.title,
    bodyMd: values.bodyMd,
    tags: values.tags,
    status: values.status,
    order: (last?.order || 0) + 1,
  });
}

export async function updateCheatsheet(id, values) {
  await connectDB();
  return Cheatsheet.findByIdAndUpdate(id, { $set: values }, { returnDocument: "after" }).lean();
}

export async function deleteCheatsheet(id) {
  await connectDB();
  const item = await Cheatsheet.findById(id).lean();
  if (!item) return null;
  await Cheatsheet.deleteOne({ _id: id });
  const rest = await Cheatsheet.find({ guide: item.guide }).sort({ order: 1 }).lean();
  await Cheatsheet.bulkWrite(rest.map((doc, index) => ({
    updateOne: { filter: { _id: doc._id }, update: { $set: { order: index + 1 } } },
  })));
  return item;
}

export async function reorderCheatsheets(guideId, orderedIds) {
  await connectDB();
  await Cheatsheet.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, guide: guideId }, update: { $set: { order: 100000 + index } } },
  })));
  await Cheatsheet.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, guide: guideId }, update: { $set: { order: index + 1 } } },
  })));
}
