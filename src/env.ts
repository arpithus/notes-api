import { z } from "zod";

// Fail fast at startup with every problem listed at once, instead of
// discovering a missing variable on the first request that needs it.
const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string()
    .refine(
      (value) => value.startsWith("postgres://") || value.startsWith("postgresql://"),
      "must be a postgres:// or postgresql:// URL",
    ),
  JWT_SECRET: z.string().min(16, "must be at least 16 characters"),
});

export type Env = z.infer<typeof envSchema>;

export function parseEnv(env: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(env);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("\n  ");
    throw new Error(`Invalid environment (see .env.example):\n  ${issues}`);
  }
  return result.data;
}
