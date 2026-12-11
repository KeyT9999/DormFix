# AI Engineering Log – Võ Đình Hoàng (DormFix)

> Individual. File: `logs/vo-dinh-hoang.md` · Student ID: `DE190218` · Role: Product/Spec owner

### 2026-12-03 – US-02: Verify acceptance criteria & UX flow for authentication
- **Goal:** Pair on `US-02` to make sure both PRD acceptance criteria are strictly satisfied (salted password hash + session token on register; HTTP `403 { "error": "Forbidden" }` when another student edits/deletes a ticket) and the UI stays clear for logged-out visitors.
- **Key prompt(s):** *"Check US-02 acceptance criteria in docs/PRD.md against the planned UI and API behavior. Keep out-of-scope features (password reset, OAuth) out of the implementation."*
- **What the agent did:** Built `AuthPanel.tsx` with Sign In / Register tabs, automatic `reporter` pre-fill from the logged-in user, read-only state on cards owned by other residents, and automated integration tests verifying AC1 and AC2 directly against SQLite.
- **What I checked:** Reviewed `docs/notes/us-02.md` against `docs/PRD.md`, checked the exact error contract (`400` for `< 8` char password, `401` for unauthenticated `POST`, `403 { "error": "Forbidden" }` for non-owner `PUT`/`DELETE`, `409` for duplicate email), and verified `npm run build` + `npm test`.
- **What was wrong / what I changed:** Cut scope during planning when checking if we needed separate `/login` and `/register` routes with React Router — kept a compact `AuthPanel` on the main page so we avoided installing a routing library not yet needed in Session 3.
- **What I learned:** Cutting unrequested UI/routing scope during Plan Mode keeps the PR small enough for teammates to review every line thoroughly.

### 2026-12-03 – Lab 04: US-04 Acceptance Criteria Verification & Client Component Tests
- **Goal:** Verify every `US-04` acceptance criterion in `docs/PRD.md` maps 1-to-1 to an automated test in `server/tests/comments.test.ts` and add React Testing Library tests for `RequestForm` and `SearchFilterBar`.
- **Key prompt(s):** *"Write React Testing Library tests for RequestForm (empty title validation, unauthenticated prompt, valid trimmed submit) and SearchFilterBar (status/category/reset callbacks)."*
- **What the agent did:** Added `client/src/tests/RequestForm.test.tsx` (3 tests) and `client/src/tests/SearchFilterBar.test.tsx` (2 tests), plus verified the full resident journey in `e2e/dormfix-flow.spec.ts` using accessible `getByRole`/`getByLabel` locators.
- **What I checked:** Confirmed `US-04` AC1 (chronological notes + status change) and AC2 (whitespace-only body returns `400 { "error": "Comment cannot be empty" }` without modifying status) both pass, and verified zero CSS-class selectors appear in `/e2e`.
- **What was wrong / what I changed:** In `e2e/health-smoke.spec.ts`, `getByRole('heading', { name: 'DormFix' })` failed Playwright strict mode because both `<h1>DormFix</h1>` and `<h2>Sign In to DormFix</h2>` matched; tightened it to `{ name: 'DormFix', exact: true }`.
- **What I learned:** Accessible role- and label-based locators immediately expose ambiguous headings and improve both test stability and UI accessibility.

### 2026-12-03 – Lab 05: Automations Write-Up & US-05 User Flow Verification
- **Goal:** Document Goal, Design, Before/After metrics, and Safety boundaries for all DormFix automations in `docs/automations.md` and verify `US-05` UX matches both acceptance criteria in `docs/PRD.md`.
- **Key prompt(s):** *"Document each automation in docs/automations.md with explicit safety rules and before/after timings, and test US-05 AC1 & AC2 in RequestForm.test.tsx."*
- **What the agent did:** Authored `docs/automations.md`, added the **Suggest Category & Priority** button with non-blocking `role="status"` feedback in `RequestForm.tsx`, and added 2 RTL tests covering auto-fill (`plumbing` + `urgent`) and graceful `503` manual fallback.
- **What I checked:** Confirmed `"Auto-triage unavailable; please choose manually"` matches `docs/PRD.md` word-for-word and never disables `Submit Request`; checked `e2e/dormfix-flow.spec.ts` exercises the Suggest button in Chromium.
- **What was wrong / what I changed:** Added client-side `> 1000` char description validation in `handleSuggestTriage()` after `code-reviewer` flagged that HTTP `400` length errors were previously shown as `"Auto-triage unavailable"`.
- **What I learned:** Non-blocking degradation is essential for AI features — an LLM outage must never prevent a resident from submitting a dorm repair ticket.

### 2026-12-03 – Lab 07: Security Regression Testing & Auth UI Hardening
- **Goal:** Verify all 4 Lab 07 security fixes with automated Vitest + Supertest regression tests and confirm the updated `AuthPanel.tsx` works smoothly in E2E tests.
- **Key prompt(s):** *"Write server/tests/security.test.ts testing privilege escalation rejection, security headers, 413 payload limit, 429 rate limit, and http:// LLM URL rejection."*
- **What the agent did:** Replaced the public `Role` dropdown in `AuthPanel.tsx` with an optional `Staff Invite Code` password input and wrote `server/tests/security.test.ts`.
- **What I checked:** Ran `npm test` (`34/34` pass) and `npm run test:e2e` (`3/3` pass), confirming students register cleanly with zero extra friction while staff escalation is blocked server-side.
- **What was wrong / what I changed:** Updated `auth-permissions.test.ts` and `comments.test.ts` to use `STAFF_INVITE_CODE` from `vitest.config.ts` instead of the removed public `role: 'staff'` parameter.
- **What I learned:** Security tests must assert both that attacks fail (`403`, `413`, `429`) and that legitimate flows still work end-to-end.

### 2026-12-03 – Lab 08: Test-Gap Audit & Bug Hunt Regression Suite
- **Goal:** Strengthen `summary.test.ts` and `RequestForm.test.tsx` based on PR #13 review findings and verify all 5 Bug Hunt regression tests fail before fixes and pass after.
- **Key prompt(s):** *"Write 5 failing regression tests in bug-hunt-solved/tests/bugs-regression.test.js reproducing each user bug report before editing src/app.js or src/store.js."*
- **What the agent did:** Wrote 5 failing tests (`5 failed / 3 passed`), fixed root causes in `app.js` and `store.js` (`8/8 passed`), and added empty-DB + `in_progress + urgent` + non-blocking submission tests on PR #13.
- **What I checked:** Confirmed every Bug Hunt failure message matched the reported symptom before fixing, and verified `onCreate` is actually invoked while the US-06 duplicate warning is displayed.
- **What was wrong / what I changed:** Replaced the weak US-06 test that had passed `onCreate={vi.fn()}` without submitting the form.
- **What I learned:** A test whose title claims "non-blocking" must actually perform the blocked-risk action and assert it succeeds.

### 2026-12-03 – Lab 09: Health Check Failure Testing & Fail-Fast Env Verification
- **Goal:** Verify `GET /health` returns HTTP `503` when the database is unreachable and `validateEnv()` rejects missing production variables before the server listens.
- **Key prompt(s):** *"Write server/tests/health-logging.test.ts testing GET /health 200 & 503 (simulated DB failure), X-Request-Id propagation, and validateEnv() fail-fast."*
- **What the agent did:** Added injectable `checkDb` option to `createApp()` and wrote 4 tests in `server/tests/health-logging.test.ts`.
- **What I checked:** Confirmed all `41/41` unit/API tests and `3/3` Playwright E2E specs pass with `pino` set to `silent` during test runs.
- **What was wrong / what I changed:** Added `X-Request-Id` pass-through validation (capping incoming header length at 64 chars) so clients and logs correlate cleanly without unbounded header reflection.
- **What I learned:** Dependency injection on `checkDb` makes testing production outage states (`503`) fast and deterministic in Vitest.

---

## Final reflection (Session 10, ~1 page)

> **Draft for the log owner to review and personalize before submission.** This draft is based on the work recorded above.

My role moved from product and specification work to QA and testing, which changed how I think about acceptance criteria. Early on, I learned to keep the scope small and make the expected behavior explicit. Later, I saw that a test can look convincing by its title and still fail to exercise the user action it claims to cover. In the duplicate-warning work, I replaced a weak test that only passed a callback with one that actually submitted the form and checked that submission remained available. That made the test useful evidence rather than just a green result.

The AI triage feature also reinforced that an AI suggestion must never block the user's core task. If the model is unavailable, the student still needs to submit a repair request manually. I used tests around both success and failure paths, and the health-check work showed me how dependency injection can make production failure states reproducible in a test environment.

If I worked on this again, I would bring dorm residents into the review earlier, especially for mobile wording and room formats. Automated tests helped us catch regressions, but they cannot tell us whether residents understand the status language or whether a warning feels helpful. Before calling this production-ready, we still need to verify the deployed URL and collect feedback from actual users. I want my next QA plan to include both strong behavior tests and a short usability session.

I expect agents to take on more of the routine test and implementation work over the next few years, so engineers will need to spend more time defining good acceptance criteria and deciding whether the evidence really supports a release. Clear writing, product judgment, accessibility awareness, and the ability to challenge a weak test will matter more than producing code quickly. I would keep the course's practical feedback and test-gap exercises. I would change the schedule to include at least one small user session before the final week, so our product decisions can be checked with residents rather than inferred only from our own experience.
