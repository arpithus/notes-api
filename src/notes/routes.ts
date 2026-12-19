import { and, desc, eq } from "drizzle-orm";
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

notesRouter.get("/", async (req: AuthedRequest, res) => {
  const rows = await db
    .select()
    .from(notes)
    .where(eq(notes.userId, req.user!.sub))
    .orderBy(desc(notes.updatedAt));
  res.json({ notes: rows });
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
