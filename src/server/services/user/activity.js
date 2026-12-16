import { connectDB } from "@/lib/db";
import { Guide } from "@/models/Guide";
import { Section } from "@/models/Section";
import { Question } from "@/models/Question";
import { UserQuestionState } from "@/models/UserQuestionState";

export async function listBookmarks(userId) {
  await connectDB();
  const states = await UserQuestionState.find({
    user: userId,
    bookmarked: true,
  }).lean();
  if (!states.length) return [];

  const guideIds = [...new Set(states.map((state) => String(state.guide)))];
  const sectionIds = [...new Set(states.map((state) => String(state.section)))];
  const questionIds = [...new Set(states.map((state) => String(state.question)))];
  const [guides, sections, questions] = await Promise.all([
    Guide.find({ _id: { $in: guideIds } }).lean(),
    Section.find({ _id: { $in: sectionIds } }).lean(),
    Question.find({ _id: { $in: questionIds } }).lean(),
  ]);
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sections.map((item) => [String(item._id), item]));
  const questionMap = new Map(questions.map((item) => [String(item._id), item]));
  const groups = new Map();

  for (const state of states) {
    const guide = guideMap.get(String(state.guide));
    const section = sectionMap.get(String(state.section));
    const question = questionMap.get(String(state.question));
    if (!guide || !section || !question) continue;
    const key = String(guide._id);
    if (!groups.has(key)) {
      groups.set(key, {
        guide: { slug: guide.slug, title: guide.title, number: guide.number },
        items: [],
      });
    }
    groups.get(key).items.push({
      id: String(question._id),
      question: question.question,
      status: state.status,
      section: { slug: section.slug, title: section.title },
    });
  }

  return [...groups.values()].sort((a, b) => a.guide.number - b.guide.number);
}

export async function listNotes(userId, { guideSlug } = {}) {
  await connectDB();
  let guideFilter = {};
  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug }).select("_id").lean();
    if (!guide) return [];
    guideFilter.guide = guide._id;
  }
  const states = await UserQuestionState.find({
    user: userId,
    note: { $nin: ["", null] },
    ...guideFilter,
  })
    .sort({ updatedAt: -1 })
    .lean();
  if (!states.length) return [];

  const guideIds = [...new Set(states.map((state) => String(state.guide)))];
  const sectionIds = [...new Set(states.map((state) => String(state.section)))];
  const questionIds = [...new Set(states.map((state) => String(state.question)))];
  const [guides, sections, questions] = await Promise.all([
    Guide.find({ _id: { $in: guideIds } }).lean(),
    Section.find({ _id: { $in: sectionIds } }).lean(),
    Question.find({ _id: { $in: questionIds } }).lean(),
  ]);
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sections.map((item) => [String(item._id), item]));
  const questionMap = new Map(questions.map((item) => [String(item._id), item]));

  return states.flatMap((state) => {
    const guide = guideMap.get(String(state.guide));
    const section = sectionMap.get(String(state.section));
    const question = questionMap.get(String(state.question));
    if (!guide || !section || !question) return [];
    return [{
      id: String(question._id),
      question: question.question,
      note: state.note,
      updatedAt: state.updatedAt,
      guide: { slug: guide.slug, title: guide.title },
      section: { slug: section.slug, title: section.title },
    }];
  });
}

export async function getRecentActivity(userId, limit = 10) {
  await connectDB();
  const states = await UserQuestionState.find({
    user: userId,
    status: { $ne: null },
  })
    .sort({ statusUpdatedAt: -1 })
    .limit(limit)
    .lean();
  if (!states.length) return [];
  const guideIds = [...new Set(states.map((state) => String(state.guide)))];
  const sectionIds = [...new Set(states.map((state) => String(state.section)))];
  const questionIds = [...new Set(states.map((state) => String(state.question)))];
  const [guides, sections, questions] = await Promise.all([
    Guide.find({ _id: { $in: guideIds } }).lean(),
    Section.find({ _id: { $in: sectionIds } }).lean(),
    Question.find({ _id: { $in: questionIds } }).lean(),
  ]);
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sections.map((item) => [String(item._id), item]));
  const questionMap = new Map(questions.map((item) => [String(item._id), item]));

  return states.flatMap((state) => {
    const guide = guideMap.get(String(state.guide));
    const section = sectionMap.get(String(state.section));
    const question = questionMap.get(String(state.question));
    if (!guide || !section || !question) return [];
    return [{
      id: String(question._id),
      question: question.question,
      status: state.status,
      statusUpdatedAt: state.statusUpdatedAt,
      guide: { slug: guide.slug, title: guide.title },
      section: { slug: section.slug, title: section.title },
    }];
  });
}
