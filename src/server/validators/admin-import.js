import { z } from "zod";

export const adminImportSchema = z.object({
  guides: z.array(z.object({
    id: z.string().optional(),
    slug: z.string().min(1).max(200),
  }).passthrough()).optional().default([]),
  sections: z.array(z.object({
    id: z.string().optional(),
    guideSlug: z.string().min(1).max(200),
    slug: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    status: z.enum(["draft", "published"]).optional().default("draft"),
    order: z.number().int().min(1).optional(),
  }).passthrough()).optional().default([]),
  questions: z.array(z.object({
    id: z.string().optional(),
    guideSlug: z.string().min(1).max(200),
    sectionSlug: z.string().min(1).max(200),
    order: z.number().int().min(1).optional(),
    question: z.string().min(1).max(10000),
    answerMd: z.string().max(50000).optional().default(""),
    hook: z.string().max(5000).optional().default(""),
    difficulty: z.enum(["easy", "medium", "hard"]).nullable().optional(),
    tags: z.array(z.string().max(100)).max(30).optional().default([]),
    status: z.enum(["draft", "published"]).optional().default("draft"),
  }).passthrough()).optional().default([]),
  cheatsheets: z.array(z.object({
    id: z.string().optional(),
    guideSlug: z.string().min(1).max(200),
    slug: z.string().min(1).max(200),
    title: z.string().min(1).max(500),
    bodyMd: z.string().max(50000).optional().default(""),
    tags: z.array(z.string().max(100)).max(30).optional().default([]),
    status: z.enum(["draft", "published"]).optional().default("draft"),
    order: z.number().int().min(1).optional(),
  }).passthrough()).optional().default([]),
}).refine((value) => JSON.stringify(value).length <= 5 * 1024 * 1024, {
  message: "Import exceeds 5 MB",
});
