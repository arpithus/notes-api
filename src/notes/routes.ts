import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { requireAuth, type AuthedRequest } from "../auth/middleware.js";
import { db } from "../db/index.js";
import { notes } from "../db/schema.js";

const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200),
  body: z.string().max(10_000).default(""),
});

const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    body: z.string().max(10_000).optional(),
  })
  .refine((value) => value.title !== undefined || value.body !== undefined, {
    message: "Provide title and/or body",
  });

function parseNoteId(raw: string | string[]): number | null {
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// Every query is scoped by userId, so another user's note looks exactly
// like a note that does not exist (404, never 403 — no existence leak).
function ownNote(userId: number, noteId: number) {
  return and(eq(notes.id, noteId), eq(notes.userId, userId));
}

export const notesRouter = Router();

notesRouter.use(requireAuth);

notesRouter.post("/", async (req: AuthedRequest, res) => {
  const parsed = createNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid note (title 1-200 chars)" });
    return;
  }
  const [note] = await db
    .insert(notes)
    .values({ userId: req.user!.sub, ...parsed.data })
    .returning();
  res.status(201).json({ note });
});

// GET /notes?limit=&offset=&q=&sort=
// - limit: 1-100, default 20. offset: >= 0, default 0.
// - q: case-insensitive substring match on title OR body.
// - sort: "updated" (default, newest first) or "created" (oldest first).
// Invalid values are a 400, never silently clamped — the client should
// know its request was wrong instead of paging over different data.
const listQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(20),
  offset: z.coerce.number().int().min(0).default(0),
  q: z.string().trim().max(200).optional(),
  sort: z.enum(["updated", "created"]).default("updated"),
});

notesRouter.get("/", async (req: AuthedRequest, res) => {
  const parsed = listQuerySchema.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Invalid query (limit 1-100, offset >= 0, sort updated|created)",
    });
    return;
  }
  const { limit, offset, q, sort } = parsed.data;

  // Escape LIKE wildcards so a q of "100%" matches literally, not as a pattern.
  const pattern = q ? `%${q.replace(/[\\%_]/g, "\\$&")}%` : undefined;
  // Search stays inside the user scope: the OR is grouped, then ANDed
  // with userId, so q can never surface another user's notes.
  const where = pattern
    ? and(
        eq(notes.userId, req.user!.sub),
        or(ilike(notes.title, pattern), ilike(notes.body, pattern)),
      )
    : eq(notes.userId, req.user!.sub);

  const [rows, [{ total }]] = await Promise.all([
    db
      .select()
      .from(notes)
      .where(where)
      .orderBy(sort === "created" ? asc(notes.createdAt) : desc(notes.updatedAt))
      .limit(limit)
      .offset(offset),
    db.select({ total: count() }).from(notes).where(where),
  ]);

  res.json({ notes: rows, total, limit, offset });
});

notesRouter.get("/:id", async (req: AuthedRequest, res) => {
  const id = parseNoteId(req.params.id);
  const [note] =
    id === null
      ? []
      : await db.select().from(notes).where(ownNote(req.user!.sub, id));
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json({ note });
});

notesRouter.patch("/:id", async (req: AuthedRequest, res) => {
  const id = parseNoteId(req.params.id);
  const parsed = updateNoteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Provide title (1-200 chars) and/or body" });
    return;
  }
  const [note] =
    id === null
      ? []
      : await db
          .update(notes)
          .set({ ...parsed.data, updatedAt: new Date() })
          .where(ownNote(req.user!.sub, id))
          .returning();
  if (!note) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.json({ note });
});

notesRouter.delete("/:id", async (req: AuthedRequest, res) => {
  const id = parseNoteId(req.params.id);
  const deleted =
    id === null
      ? []
      : await db
          .delete(notes)
          .where(ownNote(req.user!.sub, id))
          .returning({ id: notes.id });
  if (deleted.length === 0) {
    res.status(404).json({ error: "Note not found" });
    return;
  }
  res.status(204).send();
});
