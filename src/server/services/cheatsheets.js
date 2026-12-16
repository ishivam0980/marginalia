import { connectDB } from "../../lib/db.js";
import { Guide, Cheatsheet } from "../../models/index.js";
import { notFound } from "../lib/errors.js";
import { serializeDoc, serializeDocs } from "../lib/serialize.js";

export async function listCheatsheets(guideSlug, { includeDrafts = false } = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug: guideSlug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${guideSlug}" not found`);
  }

  const filter = { guide: guide._id };
  if (!includeDrafts) filter.status = "published";

  const cheatsheets = await Cheatsheet.find(filter).sort({ order: 1 }).lean();
  return serializeDocs(cheatsheets);
}

export async function getCheatsheet(guideSlug, slug, { includeDrafts = false } = {}) {
  await connectDB();

  const guide = await Guide.findOne({ slug: guideSlug }).lean();
  if (!guide || (!includeDrafts && guide.status !== "published")) {
    throw notFound(`Guide "${guideSlug}" not found`);
  }

  const filter = { guide: guide._id, slug };
  if (!includeDrafts) filter.status = "published";

  const cheatsheet = await Cheatsheet.findOne(filter).lean();
  if (!cheatsheet) {
    throw notFound(`Cheatsheet "${slug}" not found`);
  }

  return serializeDoc(cheatsheet);
}
