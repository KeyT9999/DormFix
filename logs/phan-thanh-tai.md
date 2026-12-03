# AI Engineering Log – Phan Thanh Tài (DormFix)

> Individual. File: `logs/phan-thanh-tai.md` · Student ID: `DE190491` · Role: Security & DevOps lead

### 2026-12-03 – US-03: Query validation, search performance & clean PR separation
- **Goal:** Pair on `US-03` to ensure query parameters (`status`, `category`, `q`) are strictly validated with Zod, search works safely on SQLite without raw SQL string interpolation, and the PR stays cleanly isolated from `US-02`.
- **Key prompt(s):** *"Validate GET /api/requests query params with Zod (cap q at 100 chars), avoid raw SQL LIKE interpolation, and keep US-03 commits isolated to GET /api/requests and the search bar."*
- **What the agent did:** Added bounded Zod validation (`q.trim().max(100)`) in `request-schema.ts`, filtered safely through Prisma `findMany` + normalized case-insensitive matching in `request-service.ts`, and added `SearchFilterBar` styles cleanly without touching unrelated files.
- **What I checked:** Read `git diff` across all 3 commits on `feat/us-03-filter-search`, confirmed invalid query values (`?status=invalid_state`) return HTTP `400 { "error": "..." }`, checked that zero raw SQL or secrets were added, and verified `npm run lint`, `npm run build`, and `npm test`.
- **What was wrong / what I changed:** Updated `CLAUDE.md` to enforce keeping one user story per branch/PR with small verified commits and a plan note in `docs/notes/`, and ensured `requests-search.test.ts` cleans up all 20 seeded test rows in `after()` so local dev SQLite data never bloats.
- **What I learned:** Validating query strings with explicit length bounds and using parameterized Prisma queries prevents malformed inputs from causing unexpected errors or security issues.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
