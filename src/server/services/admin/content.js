import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Guide, Section, Question, Cheatsheet, Tag, QuestionRevision, UserQuestionState } from "@/models";
import { serializeDoc } from "../../lib/serialize.js";

async function repack(model, filter, orderField = "order") {
  const docs = await model.find(filter).sort({ [orderField]: 1 }).select("_id").lean();
  await model.bulkWrite(
    docs.map((doc, index) => ({
      updateOne: {
        filter: { _id: doc._id },
        update: { $set: { [orderField]: index + 1 } },
      },
    }))
  );
}

export async function getAdminOverview() {
  await connectDB();
  const [guides, sections, questions, drafts, recent, draftQuestions] = await Promise.all([
    Guide.countDocuments(),
    Section.countDocuments(),
    Question.countDocuments(),
    Guide.countDocuments({ status: "draft" }),
    Question.find().sort({ updatedAt: -1 }).limit(10).lean(),
    Question.find({ status: "draft" }).sort({ updatedAt: -1 }).limit(10).lean(),
  ]);
  const recentQuestionIds = [...new Set([...recent, ...draftQuestions].map((q) => String(q._id)))];
  const [recentSections, recentGuides] = await Promise.all([
    Section.find({ _id: { $in: (await Question.find({ _id: { $in: recentQuestionIds } }).select("section").lean()).map((q) => q.section) } }).lean(),
    Guide.find({ _id: { $in: (await Question.find({ _id: { $in: recentQuestionIds } }).select("guide").lean()).map((q) => q.guide) } }).lean(),
  ]);
  return {
    counts: { guides, sections, questions, drafts },
    recent: recent.map((item) => ({ ...item, id: String(item._id) })),
    draftQuestions: draftQuestions.map((item) => ({ ...item, id: String(item._id) })),
    recentSections,
    recentGuides,
  };
}

export async function getAdminGuides() {
  await connectDB();
  const [guides, sections, questions] = await Promise.all([
    Guide.find().sort({ number: 1 }).lean(),
    Section.find().lean(),
    Question.find().lean(),
  ]);
  return guides.map((guide) => {
    const guideId = String(guide._id);
    return {
      id: guideId,
      number: guide.number,
      slug: guide.slug,
      title: guide.title,
      group: guide.group,
      status: guide.status,
      sectionCount: sections.filter((section) => String(section.guide) === guideId).length,
      questionCount: questions.filter((question) => String(question.guide) === guideId).length,
    };
  });
}

export async function getAdminGuide(slug) {
  await connectDB();
  const guide = await Guide.findOne({ slug }).lean();
  if (!guide) return null;
  const [sections, cheatsheets, tags] = await Promise.all([
    Section.find({ guide: guide._id }).sort({ order: 1 }).lean(),
    Cheatsheet.find({ guide: guide._id }).sort({ order: 1 }).lean(),
    Tag.find().sort({ name: 1 }).lean(),
  ]);
  const questions = await Question.find({ guide: guide._id }).sort({ section: 1, order: 1 }).lean();
  return {
    guide: serializeDoc(guide),
    sections: sections.map((section) => ({
      ...serializeDoc(section),
      questions: questions
        .filter((question) => String(question.section) === String(section._id))
        .map(serializeDoc),
    })),
    cheatsheets: cheatsheets.map(serializeDoc),
    tags: tags.map((item) => item.name),
  };
}

export async function updateGuide(slug, values) {
  await connectDB();
  return Guide.findOneAndUpdate({ slug }, { $set: values }, { returnDocument: "after" }).lean();
}

export async function createSection(guideId, title) {
  await connectDB();
  const guide = await Guide.findById(guideId);
  if (!guide) throw new Error("Guide not found");
  const last = await Section.findOne({ guide: guideId }).sort({ order: -1 }).lean();
  const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
  let uniqueSlug = slug;
  let suffix = 2;
  while (await Section.exists({ guide: guideId, slug: uniqueSlug })) {
    uniqueSlug = `${slug}-${suffix}`;
    suffix += 1;
  }
  return Section.create({ guide: guideId, title, slug: uniqueSlug, order: (last?.order || 0) + 1, status: "draft" });
}

export async function updateSection(sectionId, values) {
  await connectDB();
  if (values.title) {
    values.slug = values.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "section";
  }
  return Section.findByIdAndUpdate(sectionId, { $set: values }, { returnDocument: "after" }).lean();
}

export async function deleteSection(sectionId) {
  await connectDB();
  const section = await Section.findById(sectionId).lean();
  if (!section) return null;
  const questionIds = await Question.find({ section: sectionId }).distinct("_id");
  await Promise.all([
    UserQuestionState.deleteMany({ section: sectionId }),
    QuestionRevision.deleteMany({ question: { $in: questionIds } }),
    Question.deleteMany({ section: sectionId }),
    Section.deleteOne({ _id: sectionId }),
  ]);
  await repack(Section, { guide: section.guide });
  return { deletedQuestions: questionIds.length, guide: String(section.guide) };
}

export async function reorderSections(guideId, orderedIds) {
  await connectDB();
  const offset = 100000;
  await Section.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, guide: guideId }, update: { $set: { order: offset + index } } },
  })));
  await Section.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, guide: guideId }, update: { $set: { order: index + 1 } } },
  })));
}

export async function reorderQuestions(sectionId, orderedIds) {
  await connectDB();
  await Question.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, section: sectionId }, update: { $set: { order: 100000 + index } } },
  })));
  await Question.bulkWrite(orderedIds.map((id, index) => ({
    updateOne: { filter: { _id: id, section: sectionId }, update: { $set: { order: index + 1 } } },
  })));
  await repack(Question, { section: sectionId });
}

export async function getQuestionEditor(questionId) {
  await connectDB();
  const question = await Question.findById(questionId).lean();
  if (!question) return null;
  const [guide, section, sections, tags, revisions] = await Promise.all([
    Guide.findById(question.guide).lean(),
    Section.findById(question.section).lean(),
    Section.find({ guide: question.guide }).sort({ order: 1 }).lean(),
    Tag.find().sort({ name: 1 }).lean(),
    QuestionRevision.find({ question: questionId }).sort({ version: -1 }).lean(),
  ]);
  return {
    question: serializeDoc(question),
    guide: guide ? { id: String(guide._id), slug: guide.slug, title: guide.title } : null,
    section: section ? { id: String(section._id), slug: section.slug, title: section.title } : null,
    sections: sections.map((item) => ({ id: String(item._id), slug: item.slug, title: item.title })),
    tags: tags.map((item) => item.name),
    revisions: revisions.map(serializeDoc),
  };
}

export async function createQuestion(values) {
  await connectDB();
  const section = await Section.findById(values.section).lean();
  if (!section) throw new Error("Section not found");
  const last = await Question.findOne({ section: values.section }).sort({ order: -1 }).lean();
  const generated = new mongoose.Types.ObjectId();
  const question = await Question.create({
    guide: section.guide,
    section: section._id,
    order: (last?.order || 0) + 1,
    question: values.question,
    answerMd: values.answerMd,
    hook: values.hook,
    difficulty: values.difficulty || null,
    tags: values.tags,
    status: values.status,
    sourceKey: `admin:${generated}`,
    importedHash: "",
    version: 1,
    updatedBy: values.updatedBy,
  });
  return question;
}

export async function updateQuestion(questionId, values) {
  await connectDB();
  const existing = await Question.findById(questionId);
  if (!existing) throw new Error("Question not found");
  const changedFields = ["question", "answerMd", "hook", "difficulty", "tags"];
  const changed = changedFields.some((field) => {
    if (field === "tags") return JSON.stringify(existing[field]) !== JSON.stringify(values[field]);
    return existing[field] !== values[field];
  });

  if (changed) {
    await QuestionRevision.create({
      question: existing._id,
      version: existing.version,
      snapshot: {
        question: existing.question,
        answerMd: existing.answerMd,
        hook: existing.hook,
        difficulty: existing.difficulty,
        tags: existing.tags,
      },
      editedBy: values.updatedBy,
      reason: values.reason || "",
    });
  }

  const update = {
    question: values.question,
    answerMd: values.answerMd,
    hook: values.hook,
    difficulty: values.difficulty || null,
    tags: values.tags,
    status: values.status,
    updatedBy: values.updatedBy,
  };
  if (values.section && String(values.section) !== String(existing.section)) {
    const section = await Section.findById(values.section).lean();
    if (!section || String(section.guide) !== String(existing.guide)) throw new Error("Invalid section");
    const last = await Question.findOne({ section: values.section }).sort({ order: -1 }).lean();
    update.section = section._id;
    update.order = (last?.order || 0) + 1;
  }
  if (changed) update.version = existing.version + 1;

  await existing.updateOne({ $set: update });
  await repack(Question, { section: existing.section });
  if (update.section) await repack(Question, { section: update.section });
  return Question.findById(questionId).lean();
}

export async function deleteQuestion(questionId) {
  await connectDB();
  const question = await Question.findById(questionId).lean();
  if (!question) return null;
  await Promise.all([
    UserQuestionState.deleteMany({ question: questionId }),
    QuestionRevision.deleteMany({ question: questionId }),
    Question.deleteOne({ _id: questionId }),
  ]);
  await repack(Question, { section: question.section });
  return question;
}

export async function restoreQuestionRevision(questionId, revisionId) {
  await connectDB();
  const [question, revision] = await Promise.all([
    Question.findById(questionId),
    QuestionRevision.findById(revisionId),
  ]);
  if (!question || !revision || String(revision.question) !== String(questionId)) {
    throw new Error("Revision not found");
  }
  await QuestionRevision.create({
    question: question._id,
    version: question.version,
    snapshot: {
      question: question.question,
      answerMd: question.answerMd,
      hook: question.hook,
      difficulty: question.difficulty,
      tags: question.tags,
    },
    reason: `before restoring v${revision.version}`,
  });
  await question.updateOne({
    $set: {
      question: revision.snapshot.question,
      answerMd: revision.snapshot.answerMd,
      hook: revision.snapshot.hook,
      difficulty: revision.snapshot.difficulty,
      tags: revision.snapshot.tags,
      version: question.version + 1,
    },
  });
  return Question.findById(questionId).lean();
}
