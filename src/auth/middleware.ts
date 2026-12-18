import type { NextFunction, Request, Response } from "express";
import { verifyToken, type AuthPayload } from "./jwt.js";

export type AuthedRequest = Request & { user?: AuthPayload };

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const [scheme, token] = (req.headers.authorization ?? "").split(" ");
  const payload = scheme === "Bearer" && token ? verifyToken(token) : null;
  if (!payload) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.user = payload;
  next();
}
