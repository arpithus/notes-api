import { eq } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod";
import { db } from "../db/index.js";
import { users } from "../db/schema.js";
import { signToken } from "./jwt.js";
import { requireAuth, type AuthedRequest } from "./middleware.js";
import { hashPassword, verifyPassword } from "./password.js";

const credentialsSchema = z.object({
  email: z.email().transform((value) => value.trim().toLowerCase()),
  password: z.string().min(8).max(200),
});

export const authRouter = Router();

authRouter.post("/register", async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password (min 8 chars)" });
    return;
  }
  const { email, password } = parsed.data;
  try {
    const [user] = await db
      .insert(users)
      .values({ email, passwordHash: await hashPassword(password) })
      .returning({ id: users.id, email: users.email });
    res.status(201).json({ user, token: signToken(user) });
  } catch (error) {
    // Postgres unique_violation
    if ((error as { code?: string }).code === "23505") {
      res.status(409).json({ error: "Email already registered" });
      return;
    }
    throw error;
  }
});

authRouter.post("/login", async (req, res) => {
  const parsed = credentialsSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid email or password (min 8 chars)" });
    return;
  }
  const { email, password } = parsed.data;
  const [user] = await db.select().from(users).where(eq(users.email, email));
  // Same response whether the email exists or not.
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  res.json({
    user: { id: user.id, email: user.email },
    token: signToken(user),
  });
});

authRouter.get("/me", requireAuth, (req: AuthedRequest, res) => {
  res.json({ user: { id: req.user!.sub, email: req.user!.email } });
});
