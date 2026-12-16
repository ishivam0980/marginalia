"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/lib/auth";
import {
  rateReview,
  undoReview,
  suspendCard,
  setDailyGoal,
  addToReview,
  backfillReviewCards,
} from "@/server/services/user/review";

const result = (data) => ({ ok: true, data });
const failure = (error) => ({ ok: false, error: error?.message || "Review action failed" });

export async function rateReviewAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({
      questionId: z.string(),
      rating: z.enum(["again", "hard", "good", "easy"]),
      localDate: z.string().optional(),
    }).parse(input);
    const data = await rateReview(user.id, values.questionId, values.rating, values.localDate);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}

export async function undoReviewAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({
      questionId: z.string(),
      previousCard: z.object({
        intervalDays: z.number(),
        ease: z.number(),
        repetitions: z.number(),
        lapses: z.number(),
        dueDate: z.string(),
        lastReviewedDate: z.string().nullable().optional(),
        lastRating: z.string().nullable().optional(),
        status: z.string().nullable().optional(),
        reviewDate: z.string().optional(),
      }),
    }).parse(input);
    const data = await undoReview(user.id, values.questionId, values.previousCard);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}

export async function suspendCardAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ questionId: z.string(), suspended: z.boolean() }).parse(input);
    const data = await suspendCard(user.id, values.questionId, values.suspended);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}

export async function setDailyGoalAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ goal: z.number().int().min(1).max(100) }).parse(input);
    const data = await setDailyGoal(user.id, values.goal);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}

export async function addToReviewAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ questionId: z.string() }).parse(input);
    const data = await addToReview(user.id, values.questionId);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}

export async function backfillCardsAction() {
  try {
    const user = await requireUser();
    const data = await backfillReviewCards(user.id);
    revalidatePath("/review");
    revalidatePath("/dashboard");
    return result(data);
  } catch (error) {
    return failure(error);
  }
}
