import { connectDB } from "@/lib/db";
import { StudyPlan, Guide, Section, Question, ReviewLog, PracticeSession, Cheatsheet, CheatsheetView } from "@/models";
import { STUDY_PLANS } from "@/data/study-plans";
import { UserQuestionState } from "@/models/UserQuestionState";

export function localPlanDate() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export function addPlanDays(date, days) {
  const value = new Date(`${date}T12:00:00`);
  value.setDate(value.getDate() + days);
  return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, "0")}-${String(value.getDate()).padStart(2, "0")}`;
}

export async function getActivePlanProgress(userId, today = localPlanDate()) {
  await connectDB();
  const plan = await StudyPlan.findOne({ user: userId, status: "active" }).sort({ updatedAt: -1 }).lean();
  if (!plan) return null;
  const dayOffset = Math.max(0, Math.round((new Date(`${today}T12:00:00`) - new Date(`${plan.startDate}T12:00:00`)) / 86400000));
  let completeDays = 0;
  let completeItems = 0;
  let totalItems = 0;
  const days = [];

  for (let index = 0; index < plan.days.length; index += 1) {
    const date = addPlanDays(plan.startDate, index);
    const items = [];
    let dayCompleteCount = 0;
    for (const item of plan.days[index].items) {
      let complete = false;
      let touched = 0;
      let total = 0;
      let label = item.type;
      let comingSoon = false;
      if (item.guideSlug) {
        const guide = await Guide.findOne({ slug: item.guideSlug }).lean();
        comingSoon = !guide || guide.status !== "published";
      }
      if (comingSoon) {
        complete = true;
        label = "coming soon";
      } else if (item.type === "read" && item.guideSlug) {
        const guide = await Guide.findOne({ slug: item.guideSlug }).lean();
        if (guide) {
          const sectionFilter = { guide: guide._id, status: "published" };
          if (item.sectionOrders?.length) sectionFilter.order = { $in: item.sectionOrders };
          const sections = await Section.find(sectionFilter).lean();
          const questions = await Question.find({ guide: guide._id, section: { $in: sections.map((section) => section._id) }, status: "published" }).lean();
          const states = await UserQuestionState.find({ user: userId, question: { $in: questions.map((question) => question._id) }, status: { $ne: null } }).lean();
          total = questions.length;
          touched = states.length;
          complete = total > 0 && touched >= total;
        }
      } else if (item.type === "review") {
        const logs = await ReviewLog.countDocuments({ user: userId, date });
        touched = logs;
        total = item.count || 10;
        complete = touched >= total;
      } else if (item.type === "practice") {
        const session = await PracticeSession.findOne({
          user: userId,
          mode: item.mode,
          localDate: date,
          "scope.guideSlugs": item.guideSlug ? item.guideSlug : { $exists: true },
        }).lean();
        complete = Boolean(session);
        touched = complete ? 1 : 0;
        total = 1;
      } else if (item.type === "cheatsheet" && item.guideSlug) {
        const guide = await Guide.findOne({ slug: item.guideSlug }).lean();
        if (guide) {
          const cheatsheet = await Cheatsheet.findOne({ guide: guide._id, status: "published" }).lean();
          if (cheatsheet) complete = Boolean(await CheatsheetView.findOne({ user: userId, cheatsheet: cheatsheet._id }).lean());
        }
      }
      if (complete) dayCompleteCount += 1;
      completeItems += complete ? 1 : 0;
      totalItems += 1;
      items.push({ ...item, complete, touched, total, label, comingSoon });
    }
    if (items.length && dayCompleteCount === items.length) completeDays += 1;
    days.push({ title: plan.days[index].title, date, items, complete: items.length > 0 && dayCompleteCount === items.length, overdue: date < today && !(items.length && dayCompleteCount === items.length) });
  }

  const overdue = days.filter((day) => day.overdue).length;
  const percentage = totalItems ? Math.round((completeItems / totalItems) * 100) : 0;
  return {
    id: String(plan._id),
    title: plan.title,
    source: plan.source,
    startDate: plan.startDate,
    status: plan.status,
    currentDay: Math.min(dayOffset + 1, plan.days.length),
    overdue,
    percentage,
    catchUp: overdue ? `Catch up on ${overdue} overdue day${overdue === 1 ? "" : "s"}.` : null,
    today: days[dayOffset] || null,
    days,
  };
}
