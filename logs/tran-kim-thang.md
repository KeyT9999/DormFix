# AI Engineering Log – Trần Kim Thắng (DormFix)

> Individual. File: `logs/tran-kim-thang.md` · Student ID: `DE180020` · Role: Tech lead

### 2026-12-03 – US-02: Sign up, sign in, and owner-only permissions
- **Goal:** Implement `US-02` (register, login, `/api/auth/me`, salted password hashing, and owner-only `403 Forbidden` enforcement on `PUT`/`DELETE /api/requests/:id`) without adding unnecessary third-party auth libraries.
- **Key prompt(s):** *"Read docs/PRD.md and CLAUDE.md. Plan US-02 step by step: User schema, salted scrypt hashing via node:crypto, signed Bearer token middleware, ownerId checks returning 403 Forbidden, and client AuthPanel. Keep commits small and verify every AC."*
- **What the agent did:** Created a 4-step plan in `docs/notes/us-02.md`, added the `User` model + nullable `ownerId` relation (`prisma migrate dev --name add-user-auth`), implemented `auth-crypto.ts` (`scryptSync` + HMAC-SHA256), `auth-service.ts`, `auth-middleware.ts`, `auth-route.ts`, owner guards on `requests-route.ts`, and `AuthPanel.tsx` in small verified commits on branch `feat/us-02-auth-permissions`.
- **What I checked:** Ran `npm run lint`, `npm run build`, and `npm test` (all tests in `requests-api.test.ts` and `auth-permissions.test.ts` passed). Audited `git diff` line by line to confirm `passwordHash` is never returned by `toSafeUser()`, `AUTH_SECRET` is read from env, and Student B receives HTTP `403 { "error": "Forbidden" }` while the SQLite row remains unchanged.
- **What was wrong / what I changed:** Rejected using a hard-coded fallback secret string inside `auth-crypto.ts` and required `getAuthSecret()` to throw if `AUTH_SECRET` is missing or shorter than 16 chars; also kept `ownerId` nullable on `Request` so existing M1 SQLite rows migrate cleanly without data loss.
- **What I learned:** Reviewing the step-by-step plan and enforcing small per-step commits catches security mistakes (like fallback secrets or leaked fields) much earlier than reviewing one giant diff.

### 2026-12-03 – Lab 04: Vitest/Supertest Architecture, Isolated Test DB & US-04 Implementation
- **Goal:** Export Express `app` cleanly without calling `listen()`, isolate Vitest runs onto `server/prisma/test.db` so `dev.db` is never touched, and implement `US-04` (`Comment` + atomic status updates via Prisma `$transaction`) against pre-committed failing tests.
- **Key prompt(s):** *"Set up Vitest + Supertest exporting app from server/src/app.ts with a separate SQLite test database. Then implement US-04 Comments without editing server/tests/comments.test.ts."*
- **What the agent did:** Added `server/vitest.config.ts`, `tests/global-setup.ts` (`prisma migrate deploy` on `test.db`), `tests/helpers/db.ts`, Prisma migration `20261203012709_add_comments`, `comment-schema.ts`, `comment-service.ts`, and `CommentsSection.tsx`.
- **What I checked:** Verified `dev.db` remained untouched during `npm test`, inspected `comment-service.ts` to ensure comment creation and status update execute atomically inside `prisma.$transaction`, and confirmed `npm run lint`, `npm run build`, and `npm test` all pass.
- **What was wrong / what I changed:** Added `fileParallelism: false` in `server/vitest.config.ts` so SQLite test files execute sequentially without hitting `SQLITE_BUSY` locks, and updated `CLAUDE.md` with the rule *"Never change tests to make them pass without asking."*
- **What I learned:** Writing failing tests first forces a crisp API contract (status codes, exact error strings, atomic side effects) before touching the database schema.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
