export class AppError extends Error {
  constructor(status, code, message, details = undefined) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function notFound(message = "Resource not found", details) {
  return new AppError(404, "NOT_FOUND", message, details);
}

export function badRequest(message = "Bad request", details) {
  return new AppError(400, "BAD_REQUEST", message, details);
}

export function unauthorized(message = "Unauthorized", details) {
  return new AppError(401, "UNAUTHORIZED", message, details);
}

export function forbidden(message = "Forbidden", details) {
  return new AppError(403, "FORBIDDEN", message, details);
}

export function internal(message = "Internal server error", details) {
  return new AppError(500, "INTERNAL_ERROR", message, details);
}
