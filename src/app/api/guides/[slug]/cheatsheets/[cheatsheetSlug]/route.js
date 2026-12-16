import { withApi, methodNotAllowed } from "@/server/lib/api";
import { cheatsheetParamsSchema } from "@/server/validators/cheatsheets";
import { getCheatsheet } from "@/server/services/cheatsheets";

export const runtime = "nodejs";

export const GET = withApi(async (_req, context) => {
  const { slug, cheatsheetSlug } = cheatsheetParamsSchema.parse(await context.params);
  return getCheatsheet(slug, cheatsheetSlug);
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
