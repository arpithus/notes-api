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
- [x] Day 23: Central JSON error handler (`src/middleware/error-handler.ts`) — malformed JSON is a 400, unknown errors a generic 500 with the real error logged server-side only, with unit tests
- [x] Day 24: Graceful shutdown (`src/shutdown.ts`) — SIGTERM/SIGINT close the HTTP server then the pg pool, second signal/timeout forces exit, with unit tests
- [x] Day 25: Phase 2 wrap-up — API reference and architecture notes below; phase 3 (chat-api: WebSockets + Redis) starts Day 26

## Run locally

```bash
npm install
cp .env.example .env
npm run dev
```

Then `GET http://localhost:3000/health` returns `{ "status": "ok", "service": "notes-api" }`.

## API reference

All `/notes` routes and `GET /auth/me` require `Authorization: Bearer <JWT>`.
Notes are scoped to the authenticated user: another user's note returns 404,
not 403, so existence is not leaked.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | `{ "status": "ok", "service": "notes-api" }` |
| POST | `/auth/register` | Create account (scrypt-hashed password), returns a JWT |
| POST | `/auth/login` | Log in, returns a JWT (HS256, 7-day expiry) |
| GET | `/auth/me` | Current user from the JWT |
| POST | `/notes` | Create a note |
| GET | `/notes` | List own notes — `limit` (1–100, default 20), `offset`, `q` title/content search, `sort=updated\|created`; response includes `total` |
| GET | `/notes/:id` | Get one own note |
| PATCH | `/notes/:id` | Update one own note |
| DELETE | `/notes/:id` | Delete one own note |

Errors are JSON. Malformed JSON bodies are a 400; unknown errors are a
generic 500 with the real error logged server-side only. `/auth` is rate
limited to 100 requests / 15 min / IP (429 + `Retry-After`).

## Architecture

- `src/env.ts` — environment validated once at startup (Zod): `PORT`,
  `DATABASE_URL`, `JWT_SECRET`; every problem is listed together.
- `src/db/` — Drizzle schema (`users`, `notes` with FK cascade) + pg pool.
- `src/auth/` — scrypt password hashing, HS256 JWT sign/verify, `requireAuth`.
- `src/notes/` — user-scoped CRUD; validation schemas in `schemas.ts` so
  they unit-test without a database.
- `src/middleware/` — security headers, request-id + JSON request logging,
  rate limiting, central error handler.
- `src/shutdown.ts` — SIGTERM/SIGINT close the HTTP server, then the pool.

## Tests

```bash
npm test        # Vitest unit tests (no database needed)
npm run typecheck
```
