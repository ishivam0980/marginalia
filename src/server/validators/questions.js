import { z } from "zod";
import { slugSchema } from "./guides.js";

export const objectIdSchema = z.string().trim().regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format");

export const listQuestionsQuerySchema = z.object({
  guideSlug: slugSchema,
  section: slugSchema.optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  tag: z.string().trim().min(1).max(60).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});

export const sectionQuestionsParamSchema = z.object({
  slug: slugSchema,
  sectionSlug: slugSchema,
});

export const questionIdParamSchema = z.object({
  id: objectIdSchema,
});
