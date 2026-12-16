import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Guide, Section, Question, Cheatsheet, PracticeSession } from "@/models";
import { UserQuestionState } from "@/models/UserQuestionState";
import { UserActivity } from "@/models/UserActivity";
import { ReviewCard } from "@/models/ReviewCard";
import { setStatus } from "./states";

function localDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function resolveDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return localDateString();
  const server = new Date(`${localDateString()}T12:00:00`);
  const local = new Date(`${value}T12:00:00`);
  return Math.abs(local.getTime() - server.getTime()) <= 86400000 ? value : localDateString();
}

export async function buildPracticeSet(userId, options = {}) {
  await connectDB();
  const guides = await Guide.find({
    status: "published",
    ...(options.guideSlugs?.length ? { slug: { $in: options.guideSlugs } } : {}),
  }).lean();
  const guideIds = guides.map((guide) => guide._id);
  const filter = { status: "published", guide: { $in: guideIds } };
  if (options.sectionSlugs?.length && options.guideSlugs?.length === 1) {
    const sections = await Section.find({
      guide: guideIds[0],
      slug: { $in: options.sectionSlugs },
      status: "published",
    }).lean();
    filter.section = { $in: sections.map((section) => section._id) };
  }
  if (options.difficulty) filter.difficulty = options.difficulty;
  if (options.outputOnly) {
    const sections = await Section.find({
      guide: { $in: guideIds },
      status: "published",
      title: { $regex: /output|tricky|predict/i },
    }).lean();
    filter.section = { $in: sections.map((section) => section._id) };
  }

  let questions = await Question.find(filter).lean();
  if (options.source && options.source !== "all" && userId) {
    const stateFilter = { user: userId };
    if (options.source === "not-seen") stateFilter.status = null;
    if (["learning", "revisit", "confident"].includes(options.source)) stateFilter.status = options.source;
    if (options.source === "bookmarked") stateFilter.bookmarked = true;
    const states = await UserQuestionState.find(stateFilter).lean();
    const allowed = new Set(states.map((state) => String(state.question)));
    if (options.source === "not-seen") {
      const seen = await UserQuestionState.find({ user: userId }).select("question").lean();
      const seenIds = new Set(seen.map((state) => String(state.question)));
      questions = questions.filter((question) => !seenIds.has(String(question._id)));
    } else if (options.source === "due-for-review") {
      const today = localDateString();
      const cards = await ReviewCard.find({ user: userId, suspended: false, dueDate: { $lte: today } }).lean();
      const due = new Set(cards.map((card) => String(card.question)));
      questions = questions.filter((question) => due.has(String(question._id)));
    } else {
      questions = questions.filter((question) => allowed.has(String(question._id)));
    }
  }

  if (userId) {
    const states = await UserQuestionState.find({
      user: userId,
      question: { $in: questions.map((question) => question._id) },
    }).lean();
    const stateMap = new Map(states.map((state) => [String(state.question), state]));
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 2);
    const recent = await mongoose.model("PracticeSession").find({
      user: userId,
      startedAt: { $gte: cutoff },
    }).lean();
    const practiced = new Set(recent.flatMap((session) => (session.attempts || []).map((attempt) => String(attempt.question))));
    questions = questions.map((question) => {
      const status = stateMap.get(String(question._id))?.status;
      let weight = status === "revisit" ? 5 : status === "learning" ? 4 : status === "confident" ? 1 : 2.5;
      if (practiced.has(String(question._id))) weight *= 0.35;
      return { question, weight };
    });
    const weighted = [];
    while (weighted.length < Math.min(options.count || 10, 50, questions.length)) {
      const total = questions.reduce((sum, item) => sum + item.weight, 0);
      let pick = Math.random() * total;
      let selected = questions[0];
      let selectedIndex = 0;
      for (let index = 0; index < questions.length; index += 1) {
        pick -= questions[index].weight;
        if (pick <= 0) {
          selected = questions[index];
          selectedIndex = index;
          break;
        }
      }
      weighted.push(selected.question);
      questions.splice(selectedIndex, 1);
    }
    questions = weighted;
  } else {
    questions = [...questions].sort(() => Math.random() - 0.5);
  }

  const requested = Math.min(options.count || 10, 50);
  if (options.shuffle !== false) questions = [...questions].sort(() => Math.random() - 0.5);
  const sliced = questions.slice(0, requested);
  const sectionIds = [...new Set(sliced.map((question) => String(question.section)))];
  const [sections, guideDocs] = await Promise.all([
    Section.find({ _id: { $in: sectionIds } }).lean(),
    Guide.find({ _id: { $in: sliced.map((question) => question.guide) } }).lean(),
  ]);
  const sectionMap = new Map(sections.map((section) => [String(section._id), section]));
  const guideMap = new Map(guideDocs.map((guide) => [String(guide._id), guide]));
  return {
    questions: sliced.map((question) => {
      const section = sectionMap.get(String(question.section));
      const guide = guideMap.get(String(question.guide));
      return {
        id: String(question._id),
        question: question.question,
        answerMd: question.answerMd || "",
        hook: question.hook || "",
        tags: question.tags || [],
        difficulty: question.difficulty || null,
        guide: guide ? { id: String(guide._id), slug: guide.slug, title: guide.title } : null,
        section: section ? { id: String(section._id), slug: section.slug, title: section.title } : null,
      };
    }),
    matched: questions.length,
    fewerThanRequested: questions.length < requested,
  };
}

export async function finishPracticeSession(userId, input) {
  await connectDB();
  const startedAt = new Date(input.startedAt);
  const finishedAt = new Date();
  const attempts = (input.attempts || []).slice(0, 50).map((attempt) => ({
    question: attempt.questionId,
    guide: attempt.guideId,
    section: attempt.sectionId,
    result: attempt.result,
    timeSpentSec: Math.max(0, Math.min(86400, attempt.timeSpentSec || 0)),
    answerText: String(attempt.answerText || "").slice(0, 3000),
  }));
  const totals = attempts.reduce((sum, attempt) => ({
    got: sum.got + (attempt.result === "got" ? 1 : 0),
    partial: sum.partial + (attempt.result === "partial" ? 1 : 0),
    missed: sum.missed + (attempt.result === "missed" ? 1 : 0),
  }), { got: 0, partial: 0, missed: 0 });
  const date = resolveDate(input.localDate);
  const session = await mongoose.model("PracticeSession").create({
    user: userId,
    mode: input.mode,
    startedAt,
    finishedAt,
    durationSec: Math.max(0, Math.round((finishedAt.getTime() - startedAt.getTime()) / 1000)),
    scope: input.scope,
    attempts,
    totals,
    localDate: date,
  });
  await UserActivity.findOneAndUpdate(
    { user: userId, date },
    { $inc: { count: 1 } },
    { upsert: true }
  );
  if (input.applyToStatus) {
    for (const attempt of attempts) {
      const state = await UserQuestionState.findOne({ user: userId, question: attempt.question }).lean();
      if (attempt.result === "missed") await setStatus(userId, String(attempt.question), "revisit", date);
      if (attempt.result === "got" && !state) await setStatus(userId, String(attempt.question), "learning", date);
    }
  }
  const score = attempts.length
    ? Math.round(((totals.got + totals.partial * 0.5) / attempts.length) * 100)
    : 0;
  return { id: String(session._id), totals, score, durationSec: session.durationSec };
}

export async function getPracticeHistory(userId, limit = 10) {
  await connectDB();
  const sessions = await PracticeSession.find({ user: userId }).sort({ startedAt: -1 }).limit(limit).lean();
  return sessions.map((session) => ({
    id: String(session._id),
    mode: session.mode,
    startedAt: session.startedAt,
    durationSec: session.durationSec,
    totals: session.totals,
    score: session.attempts?.length
      ? Math.round(((session.totals.got + session.totals.partial * 0.5) / session.attempts.length) * 100)
      : 0,
  }));
}

export async function getPracticeStats(userId) {
  await connectDB();
  const sessions = await PracticeSession.find({ user: userId }).lean();
  const modes = ["flashcards", "quiz", "mock"];
  const byMode = {};
  for (const mode of modes) {
    const items = sessions.filter((session) => session.mode === mode);
    const score = items.length
      ? Math.round(items.reduce((sum, session) => {
          const attempts = session.attempts?.length || 0;
          return sum + (attempts ? (session.totals.got + session.totals.partial * 0.5) / attempts : 0);
        }, 0) / items.length * 100)
      : 0;
    byMode[mode] = { sessions: items.length, averageScore: score };
  }
  return { totalSessions: sessions.length, byMode, recent: await getPracticeHistory(userId, 10) };
}
