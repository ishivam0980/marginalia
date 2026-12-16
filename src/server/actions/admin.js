"use server";

import { z } from "zod";
import { adminImportSchema } from "@/server/validators/admin-import";
import { connectDB } from "@/lib/db";
import { Guide, Section, Question, Cheatsheet, QuestionRevision } from "@/models";
import { requireAdmin } from "@/server/lib/auth";
import {
  updateGuide,
  createSection,
  updateSection,
  deleteSection,
  reorderSections,
  reorderQuestions,
  createQuestion,
  updateQuestion,
  deleteQuestion,
  restoreQuestionRevision,
} from "@/server/services/admin/content";
import {
  renameTag,
  mergeTags,
  deleteTag,
  createCheatsheet,
  updateCheatsheet,
  deleteCheatsheet,
  reorderCheatsheets,
} from "@/server/services/admin/support";
import {
  revalidateGuide,
  revalidateQuestion,
  revalidateCheatsheet,
  revalidateAllContent,
} from "@/server/lib/cache";

function ok(data) {
  return { ok: true, data };
}

function fail(error) {
  return { ok: false, error: error?.message || "Admin action failed" };
}

export async function updateGuideAction(input) {
  try {
    await requireAdmin();
    const values = z.object({
      slug: z.string(),
      title: z.string().min(1).max(200),
      description: z.string().max(5000),
      status: z.enum(["draft", "published"]),
    }).parse(input);
    const guide = await updateGuide(values.slug, {
      title: values.title,
      description: values.description,
      status: values.status,
    });
    revalidateGuide(values.slug);
    return ok({ id: String(guide._id) });
  } catch (error) {
    return fail(error);
  }
}

export async function sectionAction(input) {
  try {
    const admin = await requireAdmin();
    const values = z.object({
      action: z.enum(["create", "update", "delete", "reorder"]),
      guideId: z.string().optional(),
      sectionId: z.string().optional(),
      title: z.string().optional(),
      status: z.enum(["draft", "published"]).optional(),
      orderedIds: z.array(z.string()).optional(),
    }).parse(input);
    let data = null;
    if (values.action === "create") data = await createSection(values.guideId, values.title || "New section");
    if (values.action === "update") data = await updateSection(values.sectionId, {
      title: values.title,
      status: values.status,
    });
    if (values.action === "delete") data = await deleteSection(values.sectionId);
    if (values.action === "reorder") await reorderSections(values.guideId, values.orderedIds || []);
    revalidateAllContent();
    return ok(data ? { id: String(data._id || data.id || ""), deletedQuestions: data.deletedQuestions } : {});
  } catch (error) {
    return fail(error);
  }
}

export async function reorderQuestionsAction(input) {
  try {
    await requireAdmin();
    const values = z.object({
      sectionId: z.string(),
      orderedIds: z.array(z.string()),
      guideSlug: z.string(),
    }).parse(input);
    await reorderQuestions(values.sectionId, values.orderedIds);
    revalidateGuide(values.guideSlug);
    return ok({});
  } catch (error) {
    return fail(error);
  }
}

export async function saveQuestionAction(input) {
  try {
    const admin = await requireAdmin();
    const values = z.object({
      id: z.string().optional(),
      section: z.string(),
      question: z.string().min(1).max(10000),
      answerMd: z.string().max(50000),
      hook: z.string().max(5000),
      difficulty: z.enum(["easy", "medium", "hard"]).nullable(),
      tags: z.array(z.string()).max(30),
      status: z.enum(["draft", "published"]),
      reason: z.string().max(500).optional(),
      savePublish: z.boolean().optional(),
    }).parse(input);
    const payload = { ...values, difficulty: values.difficulty || null, status: values.savePublish ? "published" : values.status, updatedBy: admin.email };
    const data = values.id
      ? await updateQuestion(values.id, payload)
      : await createQuestion(payload);
    const questionId = String(data._id);
    const guide = await Guide.findById(data.guide).lean();
    revalidateQuestion(questionId, guide?.slug);
    revalidateAllContent();
    return ok({ id: questionId, status: data.status });
  } catch (error) {
    return fail(error);
  }
}

export async function deleteQuestionAction(input) {
  try {
    await requireAdmin();
    const values = z.object({ id: z.string(), guideSlug: z.string() }).parse(input);
    await deleteQuestion(values.id);
    revalidateGuide(values.guideSlug);
    revalidateQuestion(values.id, values.guideSlug);
    return ok({});
  } catch (error) {
    return fail(error);
  }
}

export async function restoreRevisionAction(input) {
  try {
    await requireAdmin();
    const values = z.object({ questionId: z.string(), revisionId: z.string(), guideSlug: z.string() }).parse(input);
    const data = await restoreQuestionRevision(values.questionId, values.revisionId);
    revalidateQuestion(values.questionId, values.guideSlug);
    revalidateGuide(values.guideSlug);
    return ok({ id: String(data._id) });
  } catch (error) {
    return fail(error);
  }
}

export async function tagAction(input) {
  try {
    await requireAdmin();
    const values = z.object({
      action: z.enum(["rename", "merge", "delete"]),
      tagId: z.string(),
      name: z.string().optional(),
      targetId: z.string().optional(),
    }).parse(input);
    if (values.action === "rename") await renameTag(values.tagId, values.name || "");
    if (values.action === "merge") await mergeTags(values.tagId, values.targetId);
    if (values.action === "delete") await deleteTag(values.tagId);
    revalidateAllContent();
    return ok({});
  } catch (error) {
    return fail(error);
  }
}

export async function cheatsheetAction(input) {
  try {
    await requireAdmin();
    const values = z.object({
      action: z.enum(["create", "update", "delete", "reorder"]),
      guideId: z.string().optional(),
      guideSlug: z.string(),
      id: z.string().optional(),
      title: z.string().optional(),
      slug: z.string().optional(),
      bodyMd: z.string().optional(),
      tags: z.array(z.string()).optional(),
      status: z.enum(["draft", "published"]).optional(),
      orderedIds: z.array(z.string()).optional(),
    }).parse(input);
    let data = null;
    if (values.action === "create") data = await createCheatsheet(values.guideId, {
      title: values.title || "Untitled",
      slug: values.slug || "untitled",
      bodyMd: values.bodyMd || "",
      tags: values.tags || [],
      status: values.status || "draft",
    });
    if (values.action === "update") data = await updateCheatsheet(values.id, {
      title: values.title,
      slug: values.slug,
      bodyMd: values.bodyMd,
      tags: values.tags,
      status: values.status,
    });
    if (values.action === "delete") data = await deleteCheatsheet(values.id);
    if (values.action === "reorder") await reorderCheatsheets(values.guideId, values.orderedIds || []);
    revalidateCheatsheet(values.guideSlug);
    revalidateGuide(values.guideSlug);
    return ok(data ? { id: String(data._id) } : {});
  } catch (error) {
    return fail(error);
  }
}

export async function importContentAction(input) {
  try {
    const admin = await requireAdmin();
    const values = z.object({
      payload: adminImportSchema,
      preview: z.boolean(),
    }).parse(input);
    await connectDB();
    const payload = values.payload;
    const knownGuides = await Guide.find({
      slug: { $in: [
        ...payload.sections.map((item) => item.guideSlug),
        ...payload.questions.map((item) => item.guideSlug),
        ...payload.cheatsheets.map((item) => item.guideSlug),
      ] },
    }).lean();
    const knownMap = new Map(knownGuides.map((guide) => [guide.slug, guide]));
    const errors = [];
    for (const item of [
      ...payload.sections,
      ...payload.questions,
      ...payload.cheatsheets,
    ]) {
      if (!knownMap.has(item.guideSlug)) {
        errors.push({ path: item.guideSlug, message: "Unknown guide slug" });
      }
    }

    let createdSections = 0;
    let createdQuestions = 0;
    let updated = 0;
    let unchanged = 0;
    if (values.preview && !errors.length) {
      const [existingSections, existingQuestions] = await Promise.all([
        Section.find({ _id: { $in: payload.sections.map((item) => item.id).filter(Boolean) } }).lean(),
        Question.find({ _id: { $in: payload.questions.map((item) => item.id).filter(Boolean) } }).lean(),
      ]);
      createdSections = payload.sections.filter((item) => !item.id || !existingSections.some((section) => String(section._id) === item.id)).length;
      createdQuestions = payload.questions.filter((item) => !item.id || !existingQuestions.some((question) => String(question._id) === item.id)).length;
      updated = existingSections.length + existingQuestions.length;
    }
    if (!values.preview && !errors.length) {
      for (const item of payload.sections) {
        const guide = knownMap.get(item.guideSlug);
        if (!guide) continue;
        let section = item.id ? await Section.findById(item.id) : null;
        if (!section) {
          const last = await Section.findOne({ guide: guide._id }).sort({ order: -1 }).lean();
          await Section.create({
            guide: guide._id,
            slug: item.slug,
            title: item.title,
            status: item.status,
            order: item.order || (last?.order || 0) + 1,
          });
          createdSections += 1;
        } else {
          const changed = section.title !== item.title || section.status !== item.status || section.order !== item.order;
          if (changed) {
            await section.updateOne({ $set: { title: item.title, status: item.status, order: item.order || section.order } });
            updated += 1;
          } else unchanged += 1;
        }
      }

      for (const item of payload.questions) {
        const guide = knownMap.get(item.guideSlug);
        if (!guide) continue;
        const section = await Section.findOne({ guide: guide._id, slug: item.sectionSlug }).lean();
        if (!section) {
          errors.push({ path: `questions.${item.question}`, message: "Unknown section slug" });
          continue;
        }
        let question = item.id ? await Question.findById(item.id) : null;
        if (!question) {
          await Question.create({
            guide: guide._id,
            section: section._id,
            order: item.order || 1,
            question: item.question,
            answerMd: item.answerMd,
            hook: item.hook,
            difficulty: item.difficulty || null,
            tags: item.tags,
            status: item.status,
            sourceKey: `admin:${new (await import("mongoose")).default.Types.ObjectId()}`,
            importedHash: "",
            version: 1,
            updatedBy: admin.email,
          });
          createdQuestions += 1;
        } else {
          const changed = question.question !== item.question ||
            question.answerMd !== item.answerMd ||
            question.hook !== item.hook ||
            question.difficulty !== (item.difficulty || null) ||
            JSON.stringify(question.tags) !== JSON.stringify(item.tags);
          if (changed) {
            await QuestionRevision.create({
              question: question._id,
              version: question.version,
              snapshot: {
                question: question.question,
                answerMd: question.answerMd,
                hook: question.hook,
                difficulty: question.difficulty,
                tags: question.tags,
              },
              editedBy: admin.email,
              reason: "import",
            });
            await question.updateOne({
              $set: {
                guide: guide._id,
                section: section._id,
                order: item.order || question.order,
                question: item.question,
                answerMd: item.answerMd,
                hook: item.hook,
                difficulty: item.difficulty || null,
                tags: item.tags,
                status: item.status,
                version: question.version + 1,
                updatedBy: admin.email,
              },
            });
            updated += 1;
          } else unchanged += 1;
        }
      }

      for (const item of payload.cheatsheets) {
        const guide = knownMap.get(item.guideSlug);
        if (!guide) continue;
        if (item.id) {
          const existing = await Cheatsheet.findById(item.id);
          if (existing) {
            await existing.updateOne({ $set: { guide: guide._id, slug: item.slug, title: item.title, bodyMd: item.bodyMd, tags: item.tags, status: item.status, order: item.order || existing.order } });
            updated += 1;
          }
        } else {
          await Cheatsheet.create({
            guide: guide._id,
            slug: item.slug,
            title: item.title,
            bodyMd: item.bodyMd,
            tags: item.tags,
            status: item.status,
            order: item.order || 1,
          });
        }
      }
      revalidateAllContent();
      payload.sections.forEach((item) => revalidateGuide(item.guideSlug));
      payload.questions.forEach((item) => revalidateGuide(item.guideSlug));
      payload.cheatsheets.forEach((item) => revalidateCheatsheet(item.guideSlug));
    }

    return ok({
      created: { sections: createdSections, questions: createdQuestions },
      updated,
      unchanged,
      errors,
    });
  } catch (error) {
    if (error?.issues) {
      return fail({ message: error.issues.map((item) => `${item.path.join(".")}: ${item.message}`).join("; ") });
    }
    return fail(error);
  }
}
