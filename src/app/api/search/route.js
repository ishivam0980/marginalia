import { withApi, methodNotAllowed } from "@/server/lib/api";
import { searchQuerySchema } from "@/server/validators/search";
import { searchAll } from "@/server/services/search";

export const runtime = "nodejs";

export const GET = withApi(
  async (req) => {
    const sp = req.nextUrl.searchParams;
    const parsed = searchQuerySchema.parse({
      q: sp.get("q") ?? "",
      guide: sp.get("guide") || undefined,
      section: sp.get("section") || undefined,
      difficulty: sp.get("difficulty") || undefined,
      tag: sp.getAll("tag"),
      status: sp.get("status") || undefined,
      type: sp.get("type") || undefined,
      page: sp.get("page") || undefined,
      limit: sp.get("limit") || undefined,
    });
    return searchAll({
      q: parsed.q,
      filters: {
        guide: parsed.guide,
        section: parsed.section,
        difficulty: parsed.difficulty,
        tags: parsed.tag?.length ? parsed.tag : undefined,
        type: parsed.type,
        page: parsed.page,
      },
      limit: parsed.limit,
    });
  },
  { cacheControl: "no-store" }
);

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
