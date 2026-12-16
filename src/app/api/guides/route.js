import { withApi, methodNotAllowed } from "@/server/lib/api";
import { listGuides } from "@/server/services/guides";

export const runtime = "nodejs";

export const GET = withApi(async () => {
  return listGuides();
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
