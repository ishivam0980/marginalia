import { withApi, methodNotAllowed } from "@/server/lib/api";
import { tagsQuerySchema } from "@/server/validators/tags";
import { listTags } from "@/server/services/tags";

export const runtime = "nodejs";

export const GET = withApi(async (req) => {
  const sp = req.nextUrl.searchParams;
  const { guide } = tagsQuerySchema.parse({
    guide: sp.get("guide") || undefined,
  });
  return listTags({ guideSlug: guide });
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
