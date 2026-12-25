import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      id?: string;
    }
  }
}

const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

// Assigns each request an id (honouring a sane incoming X-Request-Id so
// logs can be correlated across services), echoes it on the response,
// and logs one JSON line per completed request.
export function requestLog(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const incoming = req.get("x-request-id");
  req.id =
    incoming && REQUEST_ID_PATTERN.test(incoming) ? incoming : randomUUID();
  res.set("X-Request-Id", req.id);

  const startedAt = process.hrtime.bigint();
  res.on("finish", () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1e6;
    console.log(
      JSON.stringify({
        requestId: req.id,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      }),
    );
  });

  next();
}
