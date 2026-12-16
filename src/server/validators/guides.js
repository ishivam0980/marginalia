import { z } from "zod";

export const slugSchema = z.string().trim().min(1).max(120).regex(/^[a-z0-9-]+$/);

export const guideSlugParamSchema = z.object({
  slug: slugSchema,
});
