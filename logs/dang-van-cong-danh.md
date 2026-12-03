# AI Engineering Log – Đặng Văn Công Danh (DormFix)

> Individual. File: `logs/dang-van-cong-danh.md` · Student ID: `DE180814` · Role: QA/Test lead

### 2026-12-03 – US-03: Filter and search maintenance requests
- **Goal:** Implement server-backed filtering (`status`, `category`) and case-insensitive search (`q`) across `room`, `title`, and `description`, plus automated tests verifying both `US-03` acceptance criteria including `< 500 ms` latency over 20 seeded requests.
- **Key prompt(s):** *"Implement US-03 from docs/PRD.md following CLAUDE.md. Extend GET /api/requests with status, category, and q filters, add a responsive SearchFilterBar component, and write automated tests seeding 20 requests across blocks A and B to assert < 500 ms search latency."*
- **What the agent did:** Wrote the step-by-step plan in `docs/notes/us-03.md`, extended `requestQuerySchema` and `listRequests()` in `server/`, created `SearchFilterBar.tsx` wired to debounced API queries in `RequestsPage.tsx`, and added `server/tests/requests-search.test.ts` on branch `feat/us-03-filter-search`.
- **What I checked:** Ran `npm run lint`, `npm run build`, and `npm test` (`requests-search.test.ts` + `requests-api.test.ts`). Verified exact match counts for `status=open` and `q=a-304` (matching room, title, and lowercase description) and confirmed search response time stayed well under 500 ms.
- **What was wrong / what I changed:** Caught a state-sync bug in `RequestsPage.tsx`: after changing a card's status from `open` to `resolved` while viewing the `open` tab, optimistic local state left the `resolved` card inside the `open` list. Changed `handleCreate`, `handleUpdate`, and `handleQuickStatus` to call `await loadRequests()` so the list always matches active filters.
- **What I learned:** Testing mutations *while filters are active* exposes stale client-state bugs that happy-path testing on an unfiltered list completely misses.

### 2026-12-03 – Lab 04: Test-first US-04 (Comments), Weak-Test Hunt & Playwright E2E
- **Goal:** Coordinate Session 4 testing upgrades: migrate API tests to Vitest + Supertest on an isolated SQLite `test.db`, build `US-04` test-first (failing tests committed before code), hunt and strengthen weak assertions, and add a full Playwright E2E user flow.
- **Key prompt(s):** *"Implement US-04 so that the tests in server/tests/comments.test.ts pass. You must NOT modify the test files. Also write a Playwright E2E test in /e2e using role/label locators only."*
- **What the agent did:** Configured Vitest + Supertest (`server/`) and Testing Library (`client/`), verified `server/tests/comments.test.ts` failed (4/4 RED, commit `179a1a5`), then implemented the `Comment` model, `GET/POST /api/requests/:id/comments`, and `CommentsSection.tsx` (turning all 4 tests GREEN without touching the test file), plus added `e2e/dormfix-flow.spec.ts`.
- **What I checked:** Verified `git diff server/tests/comments.test.ts` was empty between the failing commit and the passing implementation commit; ran `npm test` (21/21 unit+API tests) and `npm run test:e2e` (2/2 Playwright specs in Chromium).
- **What was wrong / what I changed (Weak-Test Hunt):** Found a weak test in `server/tests/requests-search.test.ts` (`expect(typeof badRes.body.error).toBe('string')`), which would pass even for an unrelated `"Internal server error"` message. Strengthened it to assert `/invalid enum value|status/i`, added an explicit >100-char query `400` test, and added missing `PUT` empty-body (`400`) and missing-ID (`404`) tests in `requests-api.test.ts`.
- **What I learned:** Checking only that an error field is a non-empty string gives false confidence — assertions must verify the actual expected failure reason and HTTP status.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
