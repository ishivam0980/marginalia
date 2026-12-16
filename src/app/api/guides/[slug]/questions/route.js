import { withApi, methodNotAllowed } from "@/server/lib/api";
import { listQuestionsQuerySchema } from "@/server/validators/questions";
import { listQuestions } from "@/server/services/questions";

export const runtime = "nodejs";

export const GET = withApi(async (req, context) => {
  const params = await context.params;
  const sp = req.nextUrl.searchParams;
  const parsed = listQuestionsQuerySchema.parse({
    guideSlug: params.slug,
    section: sp.get("section") || undefined,
    difficulty: sp.get("difficulty") || undefined,
    tag: sp.get("tag") || undefined,
    page: sp.get("page") || undefined,
    limit: sp.get("limit") || undefined,
  });

  return listQuestions({
    guideSlug: parsed.guideSlug,
    sectionSlug: parsed.section,
    difficulty: parsed.difficulty,
    tag: parsed.tag,
    page: parsed.page,
    limit: parsed.limit,
  });
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
