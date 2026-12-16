"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/server/lib/auth";
import {
  setStatus,
  toggleBookmark,
  saveNote,
  getQuestionNote,
} from "@/server/services/user/states";

const statusSchema = z.object({
  questionId: z.string(),
  status: z.enum(["learning", "confident", "revisit"]).nullable(),
  localDate: z.string().optional(),
});

const bookmarkSchema = z.object({
  questionId: z.string(),
});

const noteSchema = z.object({
  questionId: z.string(),
  text: z.string().max(5000),
});

export async function setStatusAction(input) {
  try {
    const user = await requireUser();
    const values = statusSchema.parse(input);
    const data = await setStatus(user.id, values.questionId, values.status, values.localDate);
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    revalidatePath("/bookmarks");
    revalidatePath("/notes");
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Could not update question status",
    };
  }
}

export async function toggleBookmarkAction(input) {
  try {
    const user = await requireUser();
    const values = bookmarkSchema.parse(input);
    const data = await toggleBookmark(user.id, values.questionId);
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    revalidatePath("/bookmarks");
    revalidatePath("/notes");
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Could not update bookmark",
    };
  }
}

export async function saveNoteAction(input) {
  try {
    const user = await requireUser();
    const values = noteSchema.parse(input);
    const data = await saveNote(user.id, values.questionId, values.text);
    revalidatePath("/dashboard");
    revalidatePath("/guides");
    revalidatePath("/bookmarks");
    revalidatePath("/notes");
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Could not save note",
    };
  }
}

export async function getNoteAction(input) {
  try {
    const user = await requireUser();
    const values = z.object({ questionId: z.string() }).parse(input);
    const data = await getQuestionNote(user.id, values.questionId);
    return { ok: true, data };
  } catch (error) {
    return {
      ok: false,
      error: error?.message || "Could not load note",
    };
  }
}
