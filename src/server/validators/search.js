import { z } from "zod";
import { slugSchema } from "./guides.js";

export const searchQuerySchema = z.object({
  q: z.string().trim().max(100).optional().default(""),
  guide: slugSchema.optional(),
  section: z.string().trim().optional(),
  difficulty: z.enum(["easy", "medium", "hard"]).optional(),
  tag: z.union([z.string(), z.array(z.string())]).optional(),
  status: z.enum(["not-seen", "learning", "confident", "revisit", "bookmarked", "has-note"]).optional(),
  type: z.enum(["all", "questions", "cheatsheets"]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).optional().default(20),
});
