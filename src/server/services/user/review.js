import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { ReviewCard } from "@/models/ReviewCard";
import { ReviewLog } from "@/models/ReviewLog";
import { UserActivity } from "@/models/UserActivity";
import { User } from "@/models/User";
import { Question } from "@/models/Question";
import { Guide } from "@/models/Guide";
import { Section } from "@/models/Section";
import { UserQuestionState } from "@/models/UserQuestionState";
import { applyRating, previewIntervals, addDays } from "./scheduling";

export function serverReviewDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function resolveReviewDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return serverReviewDate();
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) {
    return serverReviewDate();
  }
  const server = new Date(`${serverReviewDate()}T12:00:00`);
  const local = new Date(`${value}T12:00:00`);
  return Math.abs(local.getTime() - server.getTime()) <= 86400000 ? value : serverReviewDate();
}

export async function backfillReviewCards(userId) {
  await connectDB();
  const states = await UserQuestionState.find({ user: userId, status: { $ne: null } }).lean();
  const today = serverReviewDate();
  for (const state of states) {
    await ReviewCard.findOneAndUpdate(
      { user: userId, question: state.question },
      {
        $setOnInsert: {
          user: userId,
          question: state.question,
          guide: state.guide,
          section: state.section,
          dueDate: state.status === "revisit" ? today : state.status === "learning" ? addDays(today, 1) : addDays(today, 3),
          intervalDays: state.status === "revisit" ? 1 : state.status === "learning" ? 1 : 3,
        },
      },
      { upsert: true }
    );
  }
  return { created: states.length };
}

export async function getQueue(userId, { today, guideSlug, limit = 50 } = {}) {
  await connectDB();
  const date = resolveReviewDate(today);
  const filter = { user: new mongoose.Types.ObjectId(userId), suspended: false, dueDate: { $lte: date } };
  if (guideSlug) {
    const guide = await Guide.findOne({ slug: guideSlug }).lean();
    if (guide) filter.guide = guide._id;
  }
  const cards = await ReviewCard.find(filter).lean();
  const stateMap = new Map(
    (await UserQuestionState.find({ user: userId, question: { $in: cards.map((card) => card.question) } }).lean())
      .map((state) => [String(state.question), state])
  );
  cards.sort((a, b) => {
    if (a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
    const aStatus = stateMap.get(String(a.question))?.status;
    const bStatus = stateMap.get(String(b.question))?.status;
    if (aStatus !== bStatus) {
      if (aStatus === "revisit") return -1;
      if (bStatus === "revisit") return 1;
    }
    return String(a.question).localeCompare(String(b.question));
  });
  const sliced = cards.slice(0, limit);
  const guideIds = [...new Set(sliced.map((card) => String(card.guide)))];
  const sectionIds = [...new Set(sliced.map((card) => String(card.section)))];
  const questionIds = [...new Set(sliced.map((card) => String(card.question)))];
  const [guides, sections, questions] = await Promise.all([
    Guide.find({ _id: { $in: guideIds } }).lean(),
    Section.find({ _id: { $in: sectionIds } }).lean(),
    Question.find({ _id: { $in: questionIds } }).lean(),
  ]);
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const sectionMap = new Map(sections.map((item) => [String(item._id), item]));
  const questionMap = new Map(questions.map((item) => [String(item._id), item]));
  return sliced.map((card) => {
    const guide = guideMap.get(String(card.guide));
    const section = sectionMap.get(String(card.section));
    const question = questionMap.get(String(card.question));
    return {
      id: String(card._id),
      questionId: String(card.question),
      dueDate: card.dueDate,
      intervalDays: card.intervalDays,
      ease: card.ease,
      repetitions: card.repetitions,
      lapses: card.lapses,
      suspended: card.suspended,
      status: stateMap.get(String(card.question))?.status || null,
      preview: previewIntervals(card),
      question: question?.question || "",
      answerMd: question?.answerMd || "",
      hook: question?.hook || "",
      tags: question?.tags || [],
      difficulty: question?.difficulty || null,
      guide: guide ? { slug: guide.slug, title: guide.title } : null,
      section: section ? { slug: section.slug, title: section.title } : null,
    };
  });
}

export async function getQueueStats(userId, today) {
  await connectDB();
  const date = resolveReviewDate(today);
  const cards = await ReviewCard.find({ user: userId }).lean();
  const active = cards.filter((card) => !card.suspended);
  const dueToday = active.filter((card) => card.dueDate === date).length;
  const overdue = active.filter((card) => card.dueDate < date).length;
  const dueTomorrow = active.filter((card) => card.dueDate === addDays(date, 1)).length;
  const next7 = [];
  for (let offset = 0; offset < 7; offset += 1) {
    const day = addDays(date, offset);
    next7.push({ date: day, count: active.filter((card) => card.dueDate === day).length });
  }
  const user = await User.findById(userId).select("dailyGoal").lean();
  const logs = await ReviewLog.find({ user: userId, date }).lean();
  const uniqueReviewed = new Set(logs.map((log) => String(log.question))).size;
  return {
    dueToday,
    overdue,
    dueTomorrow,
    next7,
    totalCards: active.length,
    suspendedCount: cards.length - active.length,
    reviewedToday: uniqueReviewed,
    dailyGoal: user?.dailyGoal || 10,
    goalProgress: Math.min(100, Math.round((uniqueReviewed / (user?.dailyGoal || 10)) * 100)),
  };
}

export async function rateReview(userId, questionId, rating, localDate) {
  await connectDB();
  const date = resolveReviewDate(localDate);
  const card = await ReviewCard.findOne({ user: userId, question: questionId });
  if (!card) throw new Error("Review card not found");
  const previous = card.toObject();
  const scheduled = applyRating(card, rating);
  const newInterval = scheduled.intervalDays;
  await ReviewLog.create({
    user: userId,
    question: questionId,
    guide: card.guide,
    date,
    rating,
    previousInterval: card.intervalDays,
    newInterval,
  });
  card.intervalDays = scheduled.intervalDays;
  card.ease = scheduled.ease;
  card.repetitions = scheduled.repetitions;
  card.lapses = scheduled.lapses;
  card.lastReviewedDate = date;
  card.lastRating = rating;
  card.dueDate = addDays(date, scheduled.intervalDays);
  await card.save();

  await UserQuestionState.findOneAndUpdate(
    { user: userId, question: questionId },
    { $set: { status: scheduled.status, statusUpdatedAt: new Date(), guide: card.guide, section: card.section } },
    { upsert: true }
  );
  await UserActivity.findOneAndUpdate(
    { user: userId, date },
    { $inc: { count: 1 } },
    { upsert: true }
  );
  return {
    ok: true,
    previous,
    dueDate: card.dueDate,
    status: scheduled.status,
  };
}

export async function undoReview(userId, questionId, previousCard) {
  await connectDB();
  const card = await ReviewCard.findOne({ user: userId, question: questionId });
  if (card) {
    card.intervalDays = previousCard.intervalDays;
    card.ease = previousCard.ease;
    card.repetitions = previousCard.repetitions;
    card.lapses = previousCard.lapses;
    card.dueDate = previousCard.dueDate;
    card.lastReviewedDate = previousCard.lastReviewedDate || null;
    card.lastRating = previousCard.lastRating || null;
    await card.save();
  }
  await UserQuestionState.findOneAndUpdate(
    { user: userId, question: questionId },
    { $set: { status: previousCard.status || null } }
  );
  await ReviewLog.findOneAndDelete(
    { user: userId, question: questionId, date: previousCard.reviewDate },
    { sort: { createdAt: -1 } }
  );
  return { ok: true };
}

export async function suspendCard(userId, questionId, suspended) {
  await connectDB();
  await ReviewCard.findOneAndUpdate(
    { user: userId, question: questionId },
    { $set: { suspended } },
    { upsert: false }
  );
  return { suspended };
}

export async function addToReview(userId, questionId) {
  await connectDB();
  const state = await UserQuestionState.findOne({ user: userId, question: questionId, status: { $ne: null } }).lean();
  if (!state) throw new Error("Question has no status");
  const date = serverReviewDate();
  await ReviewCard.findOneAndUpdate(
    { user: userId, question: questionId },
    {
      $setOnInsert: {
        user: userId,
        question: questionId,
        guide: state.guide,
        section: state.section,
        dueDate: date,
        intervalDays: 1,
      },
    },
    { upsert: true }
  );
  return { dueDate: date };
}

export async function setDailyGoal(userId, goal) {
  await connectDB();
  await User.findByIdAndUpdate(userId, { $set: { dailyGoal: goal } });
  return { dailyGoal: goal };
}

export async function getReviewHistory(userId, days = 30) {
  await connectDB();
  const today = serverReviewDate();
  const logs = await ReviewLog.find({ user: userId }).sort({ createdAt: -1 }).lean();
  const last30 = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - offset);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    const count = logs.filter((log) => log.date === key).length;
    last30.push({ date: key, count });
  }
  const now = new Date(`${today}T12:00:00`);
  function cutoff(length) {
    const date = new Date(now);
    date.setDate(date.getDate() - length + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  }
  function retention(length) {
    const selected = logs.filter((log) => log.date >= cutoff(length));
    if (!selected.length) return 0;
    return Math.round((selected.filter((log) => log.rating === "good" || log.rating === "easy").length / selected.length) * 100);
  }
  const questionIds = [...new Set(logs.slice(0, 20).map((log) => String(log.question)))];
  const [questions, guides] = await Promise.all([
    Question.find({ _id: { $in: questionIds } }).lean(),
    Guide.find({ _id: { $in: [...new Set(logs.slice(0, 20).map((log) => String(log.guide)))] } }).lean(),
  ]);
  const questionMap = new Map(questions.map((item) => [String(item._id), item]));
  const guideMap = new Map(guides.map((item) => [String(item._id), item]));
  const recent = logs.slice(0, 20).flatMap((log) => {
    const question = questionMap.get(String(log.question));
    const guide = guideMap.get(String(log.guide));
    return question ? [{
      id: String(log._id),
      questionId: String(log.question),
      question: question.question,
      rating: log.rating,
      date: log.date,
      guide: guide ? { slug: guide.slug, title: guide.title } : null,
    }] : [];
  });
  return {
    last30,
    retention7: retention(7),
    retention30: retention(30),
    totalReviews: logs.length,
    recent,
  };
}
