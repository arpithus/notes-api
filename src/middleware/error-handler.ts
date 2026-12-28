import type { NextFunction, Request, Response } from "express";

// Central JSON error handler. Without it, errors that escape a route
// (including express.json() rejecting a malformed body) fall through to
// Express's default handler, which answers with an HTML page and, outside
// production, a stack trace — wrong shape for a JSON API and an
// information leak. Rules:
// - A body-parser SyntaxError is the client's fault: 400, plain message.
// - An error carrying a numeric 4xx `status` keeps that status.
// - Everything else is a 500 with a generic message; the real error is
//   logged server-side only, never sent to the client.
// - If headers are already sent, delegate to Express (it closes the
//   connection) instead of trying to write a second response.
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (res.headersSent) {
    next(err);
    return;
  }
  const status =
    err instanceof SyntaxError
      ? 400
      : typeof (err as { status?: unknown })?.status === "number" &&
          (err as { status: number }).status >= 400 &&
          (err as { status: number }).status < 500
        ? (err as { status: number }).status
        : 500;
  if (status === 500) {
    console.error(err);
  }
  res.status(status).json({
    error:
      status === 400
        ? "Malformed JSON body"
        : status === 500
          ? "Internal server error"
          : "Bad request",
  });
}
