"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/lib/auth";
import { StudyPlan } from "@/models/StudyPlan";
import { STUDY_PLANS } from "@/data/study-plans";
import { connectDB } from "@/lib/db";

const itemSchema = z.object({
  type: z.enum(["read", "review", "practice", "cheatsheet"]),
  guideSlug: z.string().nullable().optional(),
  sectionOrders: z.array(z.number()).optional(),
  count: z.number().nullable().optional(),
  mode: z.enum(["flashcards", "quiz", "mock"]).nullable().optional(),
});

const ok = (data) => ({ ok: true, data });
const fail = (error) => ({ ok: false, error: error?.message || "Could not update plan" });

export async function startPlanAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ templateId: z.string(), startDate: z.string() }).parse(input);
    const template = STUDY_PLANS.find((plan) => plan.id === values.templateId);
    if (!template) throw new Error("Plan not found");
    await connectDB();
    await StudyPlan.updateMany({ user: user.id, status: "active" }, { $set: { status: "abandoned" } });
    const plan = await StudyPlan.create({
      user: user.id,
      source: "predefined",
      templateId: template.id,
      title: template.title,
      startDate: values.startDate,
      status: "active",
      days: template.days,
    });
    revalidatePath("/plans");
    revalidatePath("/dashboard");
    return ok({ id: String(plan._id) });
  } catch (error) {
    return fail(error);
  }
}

export async function createCustomPlanAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({
      title: z.string().min(1).max(200),
      startDate: z.string(),
      days: z.array(z.object({ title: z.string(), items: z.array(itemSchema) })).min(1),
    }).parse(input);
    await connectDB();
    await StudyPlan.updateMany({ user: user.id, status: "active" }, { $set: { status: "paused" } });
    const plan = await StudyPlan.create({ user: user.id, source: "custom", title: values.title, startDate: values.startDate, status: "active", days: values.days });
    revalidatePath("/plans");
    revalidatePath("/dashboard");
    return ok({ id: String(plan._id) });
  } catch (error) {
    return fail(error);
  }
}

export async function updateCustomPlanAction(input) {
  try {
    await requireUser();
    const values = z.object({
      id: z.string(),
      title: z.string().min(1).max(200),
      days: z.array(z.object({ title: z.string(), items: z.array(itemSchema) })),
    }).parse(input);
    await connectDB();
    await StudyPlan.findByIdAndUpdate(values.id, { $set: { title: values.title, days: values.days } });
    revalidatePath("/plans");
    return ok({});
  } catch (error) {
    return fail(error);
  }
}

export async function planStatusAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({
      id: z.string(),
      status: z.enum(["active", "paused", "abandoned", "completed"]),
      shiftDays: z.number().int().min(-30).max(30).optional(),
    }).parse(input);
    await connectDB();
    const plan = await StudyPlan.findOne({ _id: values.id, user: user.id });
    if (!plan) throw new Error("Plan not found");
    if (values.status === "active") {
      await StudyPlan.updateMany({ user: user.id, status: "active", _id: { $ne: plan._id } }, { $set: { status: "paused" } });
    }
    if (values.shiftDays) {
      const date = new Date(`${plan.startDate}T12:00:00`);
      date.setDate(date.getDate() + values.shiftDays);
      plan.startDate = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    }
    plan.status = values.status;
    await plan.save();
    revalidatePath("/plans");
    revalidatePath("/dashboard");
    return ok({});
  } catch (error) {
    return fail(error);
  }
}

export async function deletePlanAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ id: z.string() }).parse(input);
    await connectDB();
    await StudyPlan.deleteOne({ _id: values.id, user: user.id });
    revalidatePath("/plans");
    return ok({});
  } catch (error) {
    return fail(error);
  }
}
