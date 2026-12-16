import { withApi, methodNotAllowed } from "@/server/lib/api";
import { questionIdParamSchema } from "@/server/validators/questions";
import { getQuestionById } from "@/server/services/questions";

export const runtime = "nodejs";

export const GET = withApi(async (_req, context) => {
  const { id } = questionIdParamSchema.parse(await context.params);
  return getQuestionById(id);
});

export const POST = methodNotAllowed;
export const PUT = methodNotAllowed;
export const PATCH = methodNotAllowed;
export const DELETE = methodNotAllowed;
