import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { Question } from "@/models/Question";
import { UserQuestionState } from "@/models/UserQuestionState";
import { UserActivity } from "@/models/UserActivity";
import { listGuides } from "@/server/services/guides";
import { ReviewCard } from "@/models/ReviewCard";
import { addDays } from "./scheduling";

function serverLocalDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function resolveLocalDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value || "")) return serverLocalDate();
  const [year, month, day] = value.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) return serverLocalDate();
  const server = new Date(`${serverLocalDate()}T12:00:00`);
  const local = new Date(`${value}T12:00:00`);
  if (Math.abs(local.getTime() - server.getTime()) > 86400000) return serverLocalDate();
  return value;
}

async function questionContext(questionId) {
  const question = await Question.findById(questionId).select("_id guide section").lean();
  if (!question) throw new Error("Question not found");
  return question;
}

export async function getSectionStates(userId, sectionId) {
  await connectDB();
  const states = await UserQuestionState.find({
    user: userId,
    section: sectionId,
  }).select("question status bookmarked note").lean();
  const cards = await ReviewCard.find({
    user: userId,
    section: sectionId,
  }).select("question dueDate suspended").lean();
  const cardMap = new Map(cards.map((card) => [String(card.question), card]));
  return Object.fromEntries(
    states.map((state) => [
      String(state.question),
      {
        status: state.status || null,
        bookmarked: Boolean(state.bookmarked),
        hasNote: Boolean(state.note),
        dueDate: cardMap.get(String(state.question))?.dueDate || null,
        suspended: cardMap.get(String(state.question))?.suspended || false,
      },
    ])
  );
}

export async function getQuestionNote(userId, questionId) {
  await connectDB();
  const state = await UserQuestionState.findOne({
    user: userId,
    question: questionId,
  }).select("note").lean();
  return { note: state?.note || "" };
}

export async function setStatus(userId, questionId, status, localDate) {
  await connectDB();
  const question = await questionContext(questionId);
  const existing = await UserQuestionState.findOne({ user: userId, question: questionId });

  const update = {
    $set: {
      guide: question.guide,
      section: question.section,
      status,
      statusUpdatedAt: status ? new Date() : null,
    },
  };
  const state = await UserQuestionState.findOneAndUpdate(
    { user: userId, question: questionId },
    update,
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  if (existing?.status !== status) {
    const date = resolveLocalDate(localDate);
    await UserActivity.findOneAndUpdate(
      { user: userId, date },
      { $inc: { count: 1 } },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
    );
  }

  if (status) {
    const interval = status === "revisit" ? 0 : status === "learning" ? 1 : 3;
    const dueDate = addDays(resolveLocalDate(localDate), interval);
    const reviewCard = await ReviewCard.findOne({ user: userId, question: questionId });
    if (reviewCard) {
      if (status === "revisit") reviewCard.dueDate = resolveLocalDate(localDate);
      await reviewCard.save();
    } else {
      await ReviewCard.create({
        user: userId,
        question: questionId,
        guide: question.guide,
        section: question.section,
        dueDate,
        intervalDays: Math.max(1, interval),
      });
    }
  } else {
    await ReviewCard.deleteOne({ user: userId, question: questionId });
  }

  if (!state.status && !state.bookmarked && !state.note) {
    await UserQuestionState.deleteOne({ _id: state._id });
  }
  return { changed: true };
}

export async function toggleBookmark(userId, questionId) {
  await connectDB();
  const question = await questionContext(questionId);
  const existing = await UserQuestionState.findOne({ user: userId, question: questionId });
  const bookmarked = !Boolean(existing?.bookmarked);

  if (!existing && !bookmarked) return { bookmarked: false };
  if (existing) {
    existing.bookmarked = bookmarked;
    await existing.save();
  } else {
    await UserQuestionState.create({
      user: userId,
      question: questionId,
      guide: question.guide,
      section: question.section,
      bookmarked,
    });
  }

  const state = await UserQuestionState.findOne({ user: userId, question: questionId });
  if (state && !state.status && !state.bookmarked && !state.note) {
    await UserQuestionState.deleteOne({ _id: state._id });
  }
  return { bookmarked };
}

export async function saveNote(userId, questionId, text) {
  await connectDB();
  const question = await questionContext(questionId);
  const existing = await UserQuestionState.findOne({ user: userId, question: questionId });

  if (!existing && !text) return { saved: true, note: "" };
  if (existing) {
    existing.note = text;
    await existing.save();
  } else {
    await UserQuestionState.create({
      user: userId,
      question: questionId,
      guide: question.guide,
      section: question.section,
      note: text,
    });
  }

  const state = await UserQuestionState.findOne({ user: userId, question: questionId });
  if (state && !state.status && !state.bookmarked && !state.note) {
    await UserQuestionState.deleteOne({ _id: state._id });
  }
  return { saved: true, note: text };
}

export async function getSearchStates(userId, questionIds) {
  await connectDB();
  if (!questionIds?.length) return {};
  const states = await UserQuestionState.find({
    user: userId,
    question: { $in: questionIds },
  }).select("question status bookmarked note").lean();
  return Object.fromEntries(
    states.map((state) => [
      String(state.question),
      {
        status: state.status || null,
        bookmarked: Boolean(state.bookmarked),
        hasNote: Boolean(state.note),
      },
    ])
  );
}

export async function filterSearchStates(userId, questionIds, status) {
  await connectDB();
  if (!status || !questionIds?.length) return questionIds || [];
  const filter = { user: userId, question: { $in: questionIds } };
  if (status === "not-seen") filter.status = null;
  if (status === "learning") filter.status = "learning";
  if (status === "confident") filter.status = "confident";
  if (status === "revisit") filter.status = "revisit";
  if (status === "bookmarked") filter.bookmarked = true;
  if (status === "has-note") filter.note = { $nin: ["", null] };
  const states = await UserQuestionState.find(filter).select("question").lean();
  if (status === "not-seen") {
    const seen = new Set(states.map((state) => String(state.question)).filter(Boolean));
    return questionIds.filter((id) => !seen.has(String(id)));
  }
  return states.map((state) => String(state.question));
}
