import { withApi, methodNotAllowed } from "@/server/lib/api";
import { guideSlugParamSchema } from "@/server/validators/guides";
import { listCheatsheets } from "@/server/services/cheatsheets";

export const runtime = "nodejs";

export const GET = withApi(async (_req, context) => {
  const { slug } = guideSlugParamSchema.parse(await context.params);
  return listCheatsheets(slug);
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
