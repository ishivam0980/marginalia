"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/lib/auth";
import { Story } from "@/models/Story";
import { connectDB } from "@/lib/db";

const storySchema = z.object({
  title: z.string().min(1).max(200),
  context: z.string().max(200).optional().default(""),
  principles: z.array(z.string()).default([]),
  situation: z.string().max(2000).optional().default(""),
  task: z.string().max(2000).optional().default(""),
  action: z.string().max(2000).optional().default(""),
  result: z.string().max(2000).optional().default(""),
  metrics: z.string().max(500).optional().default(""),
  myRole: z.string().max(500).optional().default(""),
  lessons: z.string().max(2000).optional().default(""),
  tags: z.array(z.string()).default([]),
  strength: z.number().int().min(1).max(5).default(3),
});

export async function saveStoryAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ id: z.string().optional(), ...storySchema.shape }).parse(input);
    await connectDB();
    let story;
    if (values.id) {
      story = await Story.findOneAndUpdate(
        { _id: values.id, user: user.id },
        { $set: values },
        { returnDocument: "after" }
      );
    } else {
      story = await Story.create({ ...values, user: user.id });
    }
    revalidatePath("/stories");
    revalidatePath("/dashboard");
    return { ok: true, data: { id: String(story._id) } };
  } catch (error) {
    return { ok: false, error: error?.message || "Could not save story" };
  }
}

export async function deleteStoryAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ id: z.string() }).parse(input);
    await connectDB();
    await Story.deleteOne({ _id: values.id, user: user.id });
    revalidatePath("/stories");
    revalidatePath("/dashboard");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || "Could not delete story" };
  }
}

export async function markStoryPracticedAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ id: z.string() }).parse(input);
    await connectDB();
    await Story.findOneAndUpdate(
      { _id: values.id, user: user.id },
      { $set: { lastPracticedAt: new Date() } }
    );
    revalidatePath("/stories");
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error?.message || "Could not mark practiced" };
  }
}
