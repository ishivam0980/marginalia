import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "./errors.js";

const DEFAULT_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=600";

function formatErrorResponse(err) {
  if (err instanceof AppError) {
    const body = { error: { code: err.code, message: err.message } };
    if (err.details !== undefined) body.error.details = err.details;
    return NextResponse.json(body, { status: err.status });
  }

  if (err instanceof ZodError) {
    console.error("Unhandled API error");
    return NextResponse.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request parameters",
          details: err.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        },
      },
      { status: 400 }
    );
  }

  if (err?.name === "CastError" || err?.name === "ValidationError") {
    return NextResponse.json(
      {
        error: {
          code: "BAD_REQUEST",
          message: "Invalid identifier or parameter format",
        },
      },
      { status: 400 }
    );
  }

  return NextResponse.json(
    {
      error: {
        code: "INTERNAL_ERROR",
        message: "Internal server error",
      },
    },
    { status: 500 }
  );
}

export function withApi(handler, options = {}) {
  const cacheControl = options.cacheControl ?? DEFAULT_CACHE_CONTROL;

  return async function routeHandler(req, context) {
    try {
      const result = await handler(req, context);
      const payload =
        result && typeof result === "object" && "data" in result
          ? result
          : { data: result };

      const headers = {};
      if (cacheControl) {
        headers["Cache-Control"] = cacheControl;
      }
      return NextResponse.json(payload, { status: 200, headers });
    } catch (err) {
      return formatErrorResponse(err);
    }
  };
}

export function methodNotAllowed() {
  return NextResponse.json(
    { error: { code: "METHOD_NOT_ALLOWED", message: "Method not allowed" } },
    { status: 405 }
  );
}
