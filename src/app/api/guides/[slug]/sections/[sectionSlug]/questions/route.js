import { withApi, methodNotAllowed } from "@/server/lib/api";
import { sectionQuestionsParamSchema } from "@/server/validators/questions";
import { getSectionQuestions } from "@/server/services/questions";

export const runtime = "nodejs";

export const GET = withApi(async (_req, context) => {
  const { slug, sectionSlug } = sectionQuestionsParamSchema.parse(await context.params);
  return getSectionQuestions(slug, sectionSlug);
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
