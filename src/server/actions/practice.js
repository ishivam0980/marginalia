"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/lib/auth";
import { finishPracticeSession, getPracticeStats } from "@/server/services/user/practice";

export async function finishPracticeSessionAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({
      mode: z.enum(["flashcards", "quiz", "mock"]),
      scope: z.object({
        guideSlugs: z.array(z.string()).default([]),
        sectionSlugs: z.array(z.string()).default([]),
        difficulty: z.enum(["easy", "medium", "hard"]).nullable().optional(),
        source: z.string().default("all"),
        count: z.number().int().min(1).max(50).default(10),
      }),
      attempts: z.array(z.object({
        questionId: z.string(),
        guideId: z.string(),
        sectionId: z.string(),
        result: z.enum(["got", "partial", "missed"]),
        timeSpentSec: z.number().int().min(0).max(86400).default(0),
        answerText: z.string().max(3000).optional().default(""),
      })).max(50),
      startedAt: z.string(),
      localDate: z.string().optional(),
      applyToStatus: z.boolean(),
    }).parse(input);
    const data = await finishPracticeSession(user.id, values);
    revalidatePath("/practice");
    revalidatePath("/dashboard");
    revalidatePath("/review");
    revalidatePath("/guides");
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: error?.message || "Could not save practice session" };
  }
}
