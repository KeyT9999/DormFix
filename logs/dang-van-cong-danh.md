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

### 2026-12-03 – Lab 05: `/test-and-fix` Automation & US-05 Regression Suite
- **Goal:** Build `.claude/commands/test-and-fix.md` so the agent can iterate on failing tests up to 3 times while strictly forbidden from editing test files, and expand `triage.test.ts` + E2E coverage for `US-05`.
- **Key prompt(s):** *"Create .claude/commands/test-and-fix.md that runs lint + tests, never edits tests/ or e2e/, caps retries at 3, and outputs a root-cause fix table."*
- **What the agent did:** Added `.claude/commands/test-and-fix.md`, wrote 5 failing TDD tests in `server/tests/triage.test.ts` (`7bde5ab`), then added a 6th regression test covering word-boundary collisions (`"Ceiling fan is sparking"`, `"My desk chair is slightly loose"`, `"slanted"`), `> 1000`-char `400` validation, and markdown-fenced LLM JSON.
- **What I checked:** Verified `29/29` unit+API tests (22 server + 7 client) and `2/2` Playwright E2E specs pass with zero modified TDD assertions and zero flaky timeouts.
- **What was wrong / what I changed:** Following the `code-reviewer` subagent's `[LOW]` finding on `playwright.config.ts`, pinned `LLM_API_KEY: ''` in `webServer.env` so E2E runs remain deterministic even if a developer keeps a real API key in `server/.env`.
- **What I learned:** Encoding our "never weaken tests" rule directly inside `/test-and-fix` turns a verbal guideline into a repeatable team safeguard.

### 2026-12-03 – Lab 07: Zod v4 Upgrade & Dependency Triage
- **Goal:** Triage `npm audit` advisories honestly, patch the production HIGH vulnerability in `zod`, and justify non-exploitable dev-only transitive advisories in `docs/security-report.md`.
- **Key prompt(s):** *"Upgrade zod to ^4.6.7 in server/package.json, update schemas cleanly, and re-run npm audit and all tests."*
- **What the agent did:** Upgraded `zod` from `3.24.2` to `4.6.7`, updated `request-schema.ts`, `auth-schema.ts`, `comment-schema.ts`, and `triage-schema.ts`, and documented why `prisma` CLI and `vitest` dev-only advisories are not reachable in production runtime.
- **What I checked:** Verified `npm audit --omit=dev` no longer reports `GHSA-mrhx-c7xc-m3w5` and every existing validation message test still passes verbatim.
- **What was wrong / what I changed:** Kept `status` enum error message explicit in `request-schema.ts` after Zod v4 upgrade so our Lab 04 Weak-Test Hunt regex (`/invalid enum value|status/i`) stayed green with a clearer user-facing message.
- **What I learned:** Triaging dependency scans means fixing reachable production risks immediately while documenting dev-only transitive findings with concrete exploitability reasoning.

### 2026-12-03 – Lab 08: Query Optimization & Cross-Review Heuristics
- **Goal:** Address PR #13 performance review findings (`groupBy` summary + decoupled frontend polling) and synthesize team heuristics in `docs/review-comparison.md`.
- **Key prompt(s):** *"Replace the 4 count() queries in getRequestSummary() with a single prisma.request.groupBy() and decouple loadGlobalMetadata() from search/status filters."*
- **What the agent did:** Refactored `getRequestSummary()` to a single atomic `groupBy(['status', 'priority'])` and split `loadGlobalMetadata()` from `loadRequests()` in `RequestsPage.tsx`.
- **What I checked:** Verified `summary.test.ts` (`2/2`), `npm run lint`, `npm run build`, and `git diff` to ensure zero behavioral regressions.
- **What was wrong / what I changed:** Confirmed the first guess on Bug Hunt #5 (`Object.assign({}, DEFAULT_TASK)`) still leaked shared `tags[]` and documented that incomplete guess honestly in `docs/bug-hunt.md`.
- **What I learned:** Shallow object copies still share nested array references — always write a regression test that mutates two records in sequence.

### 2026-12-03 – Lab 09: Frontend `VITE_API_URL` Wiring & Deployment Blueprints
- **Goal:** Decouple frontend API calls from localhost Vite proxy using `VITE_API_URL` for Vercel while preserving zero-config local development, and prepare `render.yaml` / `client/vercel.json`.
- **Key prompt(s):** *"Add client/src/lib/api-base.ts reading import.meta.env.VITE_API_URL (stripping trailing slashes) and wire all fetch calls in client/src/api/."*
- **What the agent did:** Added `api-base.ts`, `vite-env.d.ts`, `client/vercel.json`, `render.yaml`, and updated `requests-api.ts`, `auth-api.ts`, and `comments-api.ts`.
- **What I checked:** Verified `npm run build` compiles cleanly for both workspaces and Playwright E2E still runs seamlessly with empty `VITE_API_URL` via Vite proxy.
- **What was wrong / what I changed:** Stripped trailing slashes from `VITE_API_URL` inside `api-base.ts` so misconfigured Vercel env vars (`https://api.onrender.com/`) never generate broken `//api/requests` URLs.
- **What I learned:** Separating build-time `VITE_API_URL` and runtime `CLIENT_ORIGIN` prevents hard-coded localhost URLs from breaking production deployments.

---

## Final reflection (Session 10, ~1 page)

> **Draft for the log owner to review and personalize before submission.** This draft is based on the work recorded above.

I started as QA/Test lead and later took on the Tech lead role. Building search and filters taught me to test the whole state transition, not only the API response. A request can be correct on the server while the filtered list shown to a resident is stale after an update. The later KPI and duplicate-warning work made the same point from another angle: global counts and duplicate checks need to use the right data set regardless of the current filter. The review found that coupling, and we changed the frontend flow and the summary query based on that evidence.

Working with agents was most effective when I supplied a concrete acceptance criterion and then inspected the diff and tests myself. The test-first bug hunt also showed why reproducing a symptom before changing the code matters; my first shallow-copy fix did not isolate nested arrays, so the regression test exposed the remaining defect. I learned to treat an agent's proposed fix as a hypothesis to verify.

For another iteration, I would make the production environment part of the delivery plan earlier. We prepared configuration, health checks, and operational documents, but the repository still lacks verified public URLs and a real app screenshot. The next step should be a small phone-based pilot with dorm residents and staff, then use their feedback to refine search, room-code normalization, and the status workflow before adding larger features.

As agents become able to produce more code and tests, I think the engineer's job will shift toward setting constraints, choosing useful test cases, and finding the interactions that automated checks miss. In three to five years, review quality and debugging from evidence will be as important as implementation speed. I would keep the bug-hunt and review-comparison work because it showed how a shallow fix or weak assertion can appear successful. I would give teams a little more time to test the finished product with real users and on a deployed phone-sized view, since that is where our remaining uncertainty is.
