import { z } from "zod";
import { slugSchema } from "./guides.js";

export const tagsQuerySchema = z.object({
  guide: slugSchema.optional(),
});
