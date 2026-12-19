import express from "express";
import { authRouter } from "./auth/routes.js";
import { notesRouter } from "./notes/routes.js";

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "notes-api" });
});

app.use("/auth", authRouter);
app.use("/notes", notesRouter);

app.use((_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.listen(port, () => {
  console.log(`notes-api listening on http://localhost:${port}`);
});
