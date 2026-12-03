# AI Engineering Log – Phan Thanh Tài (DormFix)

> Individual. File: `logs/phan-thanh-tai.md` · Student ID: `DE190491` · Role: Security & DevOps lead

### 2026-12-03 – US-03: Query validation, search performance & clean PR separation
- **Goal:** Pair on `US-03` to ensure query parameters (`status`, `category`, `q`) are strictly validated with Zod, search works safely on SQLite without raw SQL string interpolation, and the PR stays cleanly isolated from `US-02`.
- **Key prompt(s):** *"Validate GET /api/requests query params with Zod (cap q at 100 chars), avoid raw SQL LIKE interpolation, and keep US-03 commits isolated to GET /api/requests and the search bar."*
- **What the agent did:** Added bounded Zod validation (`q.trim().max(100)`) in `request-schema.ts`, filtered safely through Prisma `findMany` + normalized case-insensitive matching in `request-service.ts`, and added `SearchFilterBar` styles cleanly without touching unrelated files.
- **What I checked:** Read `git diff` across all 3 commits on `feat/us-03-filter-search`, confirmed invalid query values (`?status=invalid_state`) return HTTP `400 { "error": "..." }`, checked that zero raw SQL or secrets were added, and verified `npm run lint`, `npm run build`, and `npm test`.
- **What was wrong / what I changed:** Updated `CLAUDE.md` to enforce keeping one user story per branch/PR with small verified commits and a plan note in `docs/notes/`, and ensured `requests-search.test.ts` cleans up all 20 seeded test rows in `after()` so local dev SQLite data never bloats.
- **What I learned:** Validating query strings with explicit length bounds and using parameterized Prisma queries prevents malformed inputs from causing unexpected errors or security issues.

### 2026-12-03 – Lab 04: GitHub Actions CI Pipeline & Isolated E2E Environment
- **Goal:** Configure `.github/workflows/ci.yml` to run lint, build, Vitest unit/API tests, and Playwright Chromium E2E tests automatically on every PR and push to `main` without committing `.env` files.
- **Key prompt(s):** *"Create .github/workflows/ci.yml running npm ci, Prisma generate, lint, build, npm test, Playwright Chromium install, and npm run test:e2e, with isolated e2e.db configured inside playwright.config.ts."*
- **What the agent did:** Created `.github/workflows/ci.yml`, configured `playwright.config.ts` `webServer` to run `prisma migrate deploy` against `file:./e2e.db` with dedicated test env vars, and added `playwright-report/` and `test-results/` to `.gitignore`.
- **What I checked:** Verified GitHub Actions CI run passed completely green on PR #4 and PR #5, confirmed zero `.env` or `*.db` files are tracked in Git, and verified `POST /api/requests/:id/comments` enforces staff-only `403` authorization on the server.
- **What was wrong / what I changed:** Added `npm run db:generate` right after `npm ci` in `.github/workflows/ci.yml` so Prisma Client is generated on clean CI runners before `tsc --noEmit` and `vitest run` execute.
- **What I learned:** CI runs on a clean machine with no `.env` or pre-generated client — explicitly automating `prisma generate` and isolated test DB migrations makes the pipeline repeatable for every teammate.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
