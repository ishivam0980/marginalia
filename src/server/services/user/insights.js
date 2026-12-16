import { connectDB } from "@/lib/db";
import { Guide, Section, Question, ReviewLog, PracticeSession, ReviewCard } from "@/models";
import { UserQuestionState } from "@/models/UserQuestionState";

const WEIGHTS = {
  coverageGap: 25,
  lowConfidence: 30,
  revisit: 20,
  againRate: 15,
  practiceMiss: 10,
};

export async function getInsights(userId, today) {
  await connectDB();
  const [guides, sections, questions, states, logs, practiceSessions, cards] = await Promise.all([
    Guide.find({ status: "published" }).lean(),
    Section.find({ status: "published" }).lean(),
    Question.find({ status: "published" }).lean(),
    UserQuestionState.find({ user: userId }).lean(),
    ReviewLog.find({ user: userId, date: { $gte: thirtyDaysAgo(today) } }).lean(),
    PracticeSession.find({ user: userId, startedAt: { $gte: new Date(`${thirtyDaysAgo(today)}T00:00:00`) } }).lean(),
    ReviewCard.find({ user: userId }).lean(),
  ]);
  const stateMap = new Map(states.map((state) => [String(state.question), state]));
  const guideMap = new Map(guides.map((guide) => [String(guide._id), guide]));
  const sectionMap = new Map(sections.map((section) => [String(section._id), section]));

  function analyze(items, getKey, getName) {
    return items.map((item) => {
      const key = getKey(item);
      const related = questions.filter((question) => getKey(question) === key);
      const touchedStates = related.map((question) => stateMap.get(String(question._id))).filter(Boolean);
      const touched = touchedStates.length;
      const confident = touchedStates.filter((state) => state.status === "confident").length;
      const revisit = touchedStates.filter((state) => state.status === "revisit").length;
      const relatedQuestionIds = new Set(related.map((question) => String(question._id)));
      const relatedLogs = logs.filter((log) => relatedQuestionIds.has(String(log.question)));
      const againRate = relatedLogs.length ? Math.round((relatedLogs.filter((log) => log.rating === "again").length / relatedLogs.length) * 100) : 0;
      const practiceAttempts = practiceSessions.flatMap((session) => (session.attempts || []).filter((attempt) => relatedQuestionIds.has(String(attempt.question))));
      const practiceMissRate = practiceAttempts.length ? Math.round((practiceAttempts.filter((attempt) => attempt.result === "missed").length / practiceAttempts.length) * 100) : 0;
      const lapses = cards.filter((card) => relatedQuestionIds.has(String(card.question))).reduce((sum, card) => sum + (card.lapses || 0), 0);
      const enough = touched + relatedLogs.length + practiceAttempts.length >= 5;
      const coverage = related.length ? Math.round((touched / related.length) * 100) : 0;
      const confidence = touched ? Math.round((confident / touched) * 100) : 0;
      const score = enough ? Math.round(
        ((100 - coverage) / 100) * WEIGHTS.coverageGap +
        ((100 - confidence) / 100) * WEIGHTS.lowConfidence +
        Math.min(100, revisit * 10) / 100 * WEIGHTS.revisit +
        (againRate / 100) * WEIGHTS.againRate +
        (practiceMissRate / 100) * WEIGHTS.practiceMiss
      ) : null;
      return {
        id: key,
        name: getName(item),
        coverage,
        confidence,
        confident,
        revisit,
        touched,
        againRate,
        practiceMissRate,
        lapses,
        enough,
        score,
        slug: item.slug || null,
      };
    });
  }

  const guideRows = analyze(
    guides,
    (item) => String(item._id),
    (item) => item.title
  ).map((row) => {
    const guide = guides.find((item) => String(item._id) === row.id);
    return { ...row, slug: guide?.slug || null };
  });
  const sectionRows = analyze(
    sections,
    (item) => String(item._id),
    (item) => item.title
  ).map((row) => {
    const section = sections.find((item) => String(item._id) === row.id);
    const guide = section ? guideMap.get(String(section.guide)) : null;
    return { ...row, slug: section?.slug || null, guideSlug: guide?.slug || null };
  });
  const tagCounts = new Map();
  for (const question of questions) {
    for (const tag of question.tags || []) {
      tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    }
  }
  const tagItems = [...tagCounts.entries()]
    .filter(([, count]) => count >= 3)
    .map(([name]) => ({ name }));
  const tagRows = analyze(
    tagItems,
    (item) => item.name,
    (item) => item.name
  ).map((row) => {
    const related = questions.filter((question) => (question.tags || []).includes(row.id));
    return { ...row, relatedQuestions: related.length };
  });

  const scoredGuides = guideRows.filter((item) => item.enough && item.score !== null).sort((a, b) => b.score - a.score);
  const scoredSections = sectionRows.filter((item) => item.enough && item.score !== null).sort((a, b) => b.score - a.score);
  const scoredTags = tagRows.filter((item) => item.enough && item.score !== null).sort((a, b) => b.score - a.score);
  const untouched = guideRows.filter((item) => item.touched === 0);
  const recommendations = [];
  for (const item of scoredGuides.slice(0, 3)) {
    recommendations.push({
      type: "review",
      title: `Review ${item.name}`,
      reason: `${item.revisit} revisit questions and ${item.againRate}% again-rate`,
      href: `/review?guide=${item.slug}`,
    });
  }
  for (const item of scoredSections.slice(0, 2)) {
    recommendations.push({
      type: "practice",
      title: `Practice ${item.name}`,
      reason: `${item.practiceMissRate}% recent practice misses`,
      href: item.guideSlug ? `/practice/quiz?start=1&count=10&guide=${item.guideSlug}&section=${item.slug}` : "/practice",
    });
  }
  for (const item of untouched.slice(0, 1)) {
    recommendations.push({
      type: "read",
      title: `Start ${item.name}`,
      reason: "You have not touched this guide yet",
      href: `/guides/${item.slug}`,
    });
  }

  return {
    weakestGuides: scoredGuides.slice(0, 5),
    weakestSections: scoredSections.slice(0, 5),
    weakestTags: scoredTags.slice(0, 5),
    strongestGuides: [...guideRows].sort((a, b) => b.confidence - a.confidence).slice(0, 5),
    untouched,
    recommended: recommendations.slice(0, 5),
  };
}

function thirtyDaysAgo(today) {
  const date = new Date(`${today}T12:00:00`);
  date.setDate(date.getDate() - 29);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
