import { z } from "zod";
import { withApi, methodNotAllowed } from "@/server/lib/api";
import { getSearchFacets } from "@/server/services/search";

export const runtime = "nodejs";

export const GET = withApi(
  async (req) => {
    const guide = z.string().trim().optional().parse(
      req.nextUrl.searchParams.get("guide") || undefined
    );
    return getSearchFacets(guide);
  },
  { cacheControl: "public, s-maxage=300, stale-while-revalidate=600" }
);

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
