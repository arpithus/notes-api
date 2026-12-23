import { z } from "zod";

// Validation schemas live apart from the routes so they can be unit-tested
// without importing the database module (which requires DATABASE_URL).

export const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().max(10_000).default(""),
});

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    body: z.string().max(10_000).optional(),
  })
  .refine((value) => value.title !== undefined || value.body !== undefined, {
    message: "Provide title and/or body",
  });

// GET /notes?limit=&offset=&q=&sort=
// - limit: 1-100, default 20. offset: >= 0, default 0.
// - q: case-insensitive substring match on title OR body.
// - sort: "updated" (default, newest first) or "created" (oldest first).
// Invalid values are a 400, never silently clamped — the client should
// know its request was wrong instead of paging over different data.
export const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(["updated", "created"]).default("updated"),
});
