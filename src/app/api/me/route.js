import { withApi, methodNotAllowed } from "@/server/lib/api";
import { requireUser } from "@/server/lib/auth";

export const runtime = "nodejs";

export const GET = withApi(
  async () => {
    const user = await requireUser();
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: user.image,
      role: user.role,
      theme: user.theme,
    };
  },
  { cacheControl: "no-store" }
);

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
