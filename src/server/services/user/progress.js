import { connectDB } from "@/lib/db";
import mongoose from "mongoose";
import { UserQuestionState } from "@/models/UserQuestionState";
import { UserActivity } from "@/models/UserActivity";
import { listGuides } from "@/server/services/guides";

export async function getProgress(userId) {
  await connectDB();
  const content = await listGuides();
  const liveGuides = content.groups.flatMap((group) => group.guides);
  const guideStates = await UserQuestionState.aggregate([
    { $match: { user: new mongoose.Types.ObjectId(userId), status: { $ne: null } } },
    { $group: { _id: { guide: "$guide", status: "$status" }, count: { $sum: 1 } } },
  ]);

  const map = new Map();
  for (const row of guideStates) {
    const guideId = String(row._id.guide);
    if (!map.has(guideId)) map.set(guideId, { learning: 0, confident: 0, revisit: 0 });
    map.get(guideId)[row._id.status] = row.count;
  }

  const perGuide = liveGuides
    .filter((guide) => guide.questionCount > 0)
    .map((guide) => {
      const counts = map.get(String(guide.id)) || { learning: 0, confident: 0, revisit: 0 };
      const touched = counts.learning + counts.confident + counts.revisit;
      const total = guide.questionCount || 0;
      return {
        ...guide,
        counts,
        total,
        untouched: Math.max(0, total - touched),
        touched,
        confidentPercent: total ? Math.round((counts.confident / total) * 100) : 0,
        touchedPercent: total ? Math.round((touched / total) * 100) : 0,
      };
    });

  const overall = perGuide.reduce(
    (result, guide) => ({
      total: result.total + guide.total,
      learning: result.learning + guide.counts.learning,
      confident: result.confident + guide.counts.confident,
      revisit: result.revisit + guide.counts.revisit,
      touched: result.touched + guide.touched,
    }),
    { total: 0, learning: 0, confident: 0, revisit: 0, touched: 0 }
  );

  overall.confidentPercent = overall.total
    ? Math.round((overall.confident / overall.total) * 100)
    : 0;
  overall.touchedPercent = overall.total
    ? Math.round((overall.touched / overall.total) * 100)
    : 0;

  return { overall, perGuide };
}

function serverDateString() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export async function getStreak(userId, todayLocalDate) {
  await connectDB();
  const today = /^\d{4}-\d{2}-\d{2}$/.test(todayLocalDate || "")
    ? todayLocalDate
    : serverDateString();
  const activities = await UserActivity.find({ user: userId }).sort({ date: 1 }).lean();
  const map = new Map(activities.map((item) => [item.date, item.count]));
  const last30 = [];
  for (let offset = 29; offset >= 0; offset -= 1) {
    const date = new Date(`${today}T12:00:00`);
    date.setDate(date.getDate() - offset);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    last30.push({ date: key, count: map.get(key) || 0 });
  }

  let cursor = new Date(`${today}T12:00:00`);
  if (!map.get(today)) cursor.setDate(cursor.getDate() - 1);
  let current = 0;
  while (map.get(`${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(cursor.getDate()).padStart(2, "0")}`) > 0) {
    current += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const activity of activities) {
    if (activity.count <= 0) continue;
    const date = new Date(`${activity.date}T12:00:00`);
    if (previous) {
      const expected = new Date(previous);
      expected.setDate(expected.getDate() + 1);
      run = date.getTime() === expected.getTime() ? run + 1 : 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    previous = date;
  }

  return { current, longest, last30 };
}
