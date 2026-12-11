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

### 2026-12-03 – Lab 05: `.claude/` Automations, Playwright MCP & US-05 AI Triage
- **Goal:** Package our repeated DormFix workflows into reusable project-scoped automations (`.claude/commands/test-and-fix.md`, `.claude/commands/new-endpoint.md`, read-only `.claude/agents/code-reviewer.md`, `.mcp.json` Playwright MCP) and use them to deliver **Feature 4 (`US-05` – AI-assisted triage)**.
- **Key prompt(s):** *"/new-endpoint US-05 requests/triage — implement POST /api/requests/triage with 4.5 s LLM timeout, Zod output validation, and 503 non-blocking fallback. Then run the read-only code-reviewer subagent on the branch."*
- **What the agent did:** Created the 3 `.claude/` extensions + `.mcp.json` + `docs/automations.md` (PR #6), then built `US-05` test-first (`triage-schema.ts`, `triage-service.ts`, `POST /api/requests/triage`, and UI `Suggest Category & Priority` button) and audited the branch with the read-only `code-reviewer` subagent.
- **What I checked:** Verified `29/29` Vitest/Supertest/RTL tests and `2/2` Playwright E2E specs pass locally and in GitHub Actions CI, and confirmed `.claude/agents/code-reviewer.md` omits `Edit`/`Write` tools.
- **What was wrong / what I changed:** Our read-only `code-reviewer` subagent caught two real `MED` bugs before PR #7 opened: (1) substring regex collisions in `triage-service.ts` (`"slightly"` matched `"light"`, `"slanted"` matched `"lan"`, `"Ceiling fan is sparking"` matched `plumbing` before `electrical`), and (2) an async race condition in `RequestForm.tsx` when submitting/cancelling while triage is in flight. Fixed both with `\b` word boundaries, electrical-first ordering, `triageSeqRef` stale-response guard, and added regression tests.
- **What I learned:** Giving a review subagent a fresh context and a strictly read-only tool list (`Read, Grep, Glob, Bash`) produces sharper bug catches without risking unapproved edits.

### 2026-12-03 – Lab 07: Security Audit, 4 Root-Cause Fixes & Semgrep CI
- **Goal:** Run `npm audit`, manual OWASP checks, and Semgrep SAST in CI, fix ≥ 3 real security issues at the root cause, and document everything in `docs/security-report.md`.
- **Key prompt(s):** *"Audit DormFix for OWASP risks, lock down public staff role self-escalation using STAFF_INVITE_CODE, add security headers + 32kb limit + rate limiting, upgrade zod to >=4.6.7, and add Semgrep to CI."*
- **What the agent did:** Fixed privilege escalation (Issue #11), added `security-headers.ts` + `rate-limit.ts` + `32kb` JSON limit, upgraded `zod@^4.6.7` (resolving `GHSA-mrhx-c7xc-m3w5`), enforced `https:` on `LLM_API_URL`, added `server/tests/security.test.ts` (4 tests), and added the Semgrep `security` job to `.github/workflows/ci.yml`.
- **What I checked:** Re-ran `npm audit` confirming `zod` HIGH vulnerability disappeared, verified all `34/34` tests + `3/3` E2E + Semgrep CI job pass green, and audited `git diff` to ensure zero `// nosemgrep` bypasses.
- **What was wrong / what I changed:** Migrated Zod v3 `required_error`/`errorMap` syntax cleanly to Zod v4 `{ error }` options across all 4 schema files without weakening a single validation assertion.
- **What I learned:** Real security hardening fixes root causes (server-side invite validation, protocol checks, rate limits) and locks them in with regression tests + CI SAST.

### 2026-12-03 – Lab 08: Human vs. AI Code Review & 5-Bug Hunt
- **Goal:** Compare Human vs. AI code review empirically on PR #13 (`GET /api/requests/summary` + US-06 duplicate room warning) and solve all 5 seeded bugs in `Instructor/demos/bug-hunt/` test-first.
- **Key prompt(s):** *"Review git diff main...HEAD against Issues #9 and #10 using categories [correctness, security, performance, readability, tests, api-design, ux, docs]. Only report confident issues."*
- **What the agent did:** Produced 8 valid categorized findings on PR #13 (including `existingRequests` filter coupling and `4x count()` → `groupBy()`), fixed 6 priority findings in follow-up commits, and verified 8/8 tests green on all 5 Bug Hunt bugs.
- **What I checked:** Verified `docs/review-comparison.md` counts match actual PR #13 comments, ran `npm test` (`37/37`) + `npm run test:e2e` (`3/3`), and verified Bug 5 in `bug-hunt-solved/` needed deep array isolation (not just shallow `Object.assign({}, DEFAULT_TASK)`).
- **What was wrong / what I changed:** Fixed `RequestsPage.tsx` to maintain unfiltered `allRequests` for US-06 duplicate warnings and decoupled `loadGlobalMetadata()` from filter changes.
- **What I learned:** AI excels at mechanical query/test-gap catches, while humans remain essential for real-user domain UX and scope trade-offs.

### 2026-12-03 – Lab 09: Production Deployment Prep, Pino Logging & Incident Drill Docs (M3)
- **Goal:** Prepare DormFix for Render + Vercel + Neon PostgreSQL deployment with fail-fast env validation, DB-backed `GET /health` (`200`/`503`), structured Pino JSON logging + `requestId`, `render.yaml`/`vercel.json`, Runbook, and blameless Postmortem.
- **Key prompt(s):** *"Add PostgreSQL production Prisma schema, fail-fast validateEnv(), DB-checked GET /health (200/503), pino JSON request logging with X-Request-Id, and Render/Vercel deploy blueprints."*
- **What the agent did:** Created `schema.postgresql.prisma`, `server/src/lib/env.ts`, `server/src/lib/logger.ts`, `render.yaml`, `client/vercel.json`, `client/src/lib/api-base.ts`, `server/tests/health-logging.test.ts`, `docs/runbook.md`, `docs/postmortem-drill.md`, and `docs/demo-day-slides.md`.
- **What I checked:** Verified `npm test` (`41/41`), `npm run test:e2e` (`3/3`), and GitHub Actions CI (`test` + Semgrep `security`) all pass green, and confirmed Pino redacts `authorization` and `password` fields.
- **What was wrong / what I changed:** Kept SQLite `schema.prisma` for local/CI tests alongside `schema.postgresql.prisma` for Render so zero CI tests broke when adding PostgreSQL production support.
- **What I learned:** A real DB-backed `/health` endpoint plus `requestId`-correlated JSON logs cut incident diagnosis time from guesswork down to minutes.

---

## Final reflection (Session 10, ~1 page)

> **Draft for the log owner to review and personalize before submission.** This draft is based on the work recorded above.

Across this project, my work shifted from building core authentication and AI triage to taking responsibility for security and operations. The biggest change in how I use coding agents is that I now give them a bounded task and a clear way to check the result. During US-02, planning helped surface the risk of a hard-coded fallback secret before it entered the implementation. Later, the read-only reviewer caught real regex collisions and an async race in triage. I did not accept the review output blindly: I traced both findings to the code, fixed the behavior, and added regression tests.

I also learned that a green feature test is not enough to operate a service. The health endpoint and request IDs made the database incident drill much easier to diagnose than guessing from the UI. Keeping SQLite for local tests while preparing a separate PostgreSQL production schema helped us make that deployment change without destabilizing the test setup. The main thing I would do earlier next time is verify the hosting and environment configuration before Demo Day week. Our repository has deployment instructions and a runbook, but the public URLs still need to be recorded and checked. For the next project, I want to keep the least-privilege review workflow and add a small real-user pilot before treating our assumptions as validated.

Over the next three to five years, I expect coding agents to handle more routine implementation and maintenance, while engineers remain accountable for choosing the right behavior, controlling access, and proving that changes work in production. The skills I want to keep strengthening are threat modeling, system design, evidence-based debugging, and explaining tradeoffs to teammates. In this course I would keep the test-first exercises, security review, and incident drill because each made an abstract risk concrete. I would start deployment work earlier so the final demo is about the product rather than missing environment setup.
