import type { NextFunction, Request, Response } from "express";

// Conservative security headers for a JSON API. Written by hand instead
// of pulling in helmet so each header's purpose stays visible:
// - X-Content-Type-Options: stop browsers MIME-sniffing JSON as HTML.
// - X-Frame-Options / frame-ancestors: this API is never meant to be
//   framed, so deny it (clickjacking).
// - Referrer-Policy: don't leak API URLs (which may carry note ids)
//   to other origins.
// - Cross-Origin-Resource-Policy: only same-origin pages may embed
//   responses; cross-origin fetch still needs CORS, added separately.
// - Cache-Control: authenticated API responses must not be stored by
//   shared caches by default; routes can override for public data.
export function securityHeaders(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  res.set("X-Content-Type-Options", "nosniff");
  res.set("X-Frame-Options", "DENY");
  res.set("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
  res.set("Referrer-Policy", "no-referrer");
  res.set("Cross-Origin-Resource-Policy", "same-origin");
  res.set("Cache-Control", "no-store");
  next();
}
