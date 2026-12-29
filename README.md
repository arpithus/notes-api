# notes-api

Notes API built with TypeScript, Express, PostgreSQL, Drizzle ORM and JWT auth.

Phase 2 (Days 11–25) of my [100 Days of GitHub](https://github.com/arpithus/100-days-of-code) backend track. Phase 1 was [task-api](https://github.com/arpithus/task-api), an in-memory/file-store CRUD API; this phase moves to a real database and authentication.

## Roadmap

- [x] Day 11: project scaffold — Express + TypeScript, `/health`, JSON 404 handler
- [x] Day 12: PostgreSQL + Drizzle schema (users, notes) and initial migration (`drizzle/0000_init_users_notes.sql`); run `npm run db:migrate` with `DATABASE_URL` set
- [x] Day 13: Auth — register/login (`POST /auth/register`, `POST /auth/login`, `GET /auth/me`), scrypt password hashing, HS256 JWT (7-day expiry), `requireAuth` middleware
- [x] Day 14: Notes CRUD scoped to the authenticated user (`POST/GET/PATCH/DELETE /notes`, other users' notes return 404)
- [x] Day 15: Pagination, filtering and search on GET /notes (limit/offset, title/content search, createdAt sorting)
- [x] Day 16: Tests with Vitest for auth (password hashing, JWT sign/verify, tampered-token rejection)
- [x] Day 17: Auth test coverage for expired tokens and wrong-secret verification
- [x] Day 18: Notes validation schemas extracted to `src/notes/schemas.ts` with unit tests (create/update/list-query), so they test without a database

- [x] Day 19: In-memory rate limiting on /auth (100 requests / 15 min per IP, 429 + Retry-After) with unit tests
- [x] Day 20: Request-id + structured JSON request logging middleware (`X-Request-Id` honoured/echoed, one log line per request) with unit tests
- [x] Day 21: Security-headers middleware (nosniff, frame denial + CSP `default-src 'none'`, no-referrer, same-origin resource policy, `Cache-Control: no-store`) with unit tests

- [x] Day 22: Environment validation at startup (`src/env.ts`, Zod) — PORT/DATABASE_URL/JWT_SECRET checked once, every problem listed together, with unit tests
- [x] Day 24: Graceful shutdown (`src/shutdown.ts`) — SIGTERM/SIGINT close the HTTP server then the pg pool, second signal/timeout forces exit, with unit tests
- [x] Day 23: Central JSON error handler (`src/middleware/error-handler.ts`) — malformed JSON is a 400, unknown errors a generic 500 with the real error logged server-side only, with unit tests

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Then `GET http://localhost:3000/health` returns `{ "status": "ok", "service": "notes-api" }`.
