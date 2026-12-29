import express from "express";
import { authRouter } from "./auth/routes.js";
import { notesRouter } from "./notes/routes.js";
import { rateLimit } from "./middleware/rate-limit.js";
import { requestLog } from "./middleware/request-log.js";
import { securityHeaders } from "./middleware/security-headers.js";
import { errorHandler } from "./middleware/error-handler.js";
import { parseEnv } from "./env.js";
import { pool } from "./db/index.js";
import { createShutdownHandler } from "./shutdown.js";

const app = express();
const { PORT: port } = parseEnv(process.env);

app.use(securityHeaders);
app.use(requestLog);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "notes-api" });
});

app.use("/auth", rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }), authRouter);
app.use("/notes", notesRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use(errorHandler);

const server = app.listen(port, () => {
  console.log(`notes-api listening on http://localhost:${port}`);
});

const shutdown = createShutdownHandler({
  closeServer: () =>
    new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    ),
  closePool: () => pool.end(),
});
process.on("SIGTERM", () => void shutdown("SIGTERM"));
process.on("SIGINT", () => void shutdown("SIGINT"));
