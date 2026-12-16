import { z } from "zod";
import { slugSchema } from "./guides.js";

export const cheatsheetParamsSchema = z.object({
  slug: slugSchema,
  cheatsheetSlug: slugSchema,
});
