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

### 2026-12-03 – Lab 05: Read-Only Subagent Safety, MCP Trust & LLM Guardrails
- **Goal:** Enforce least-privilege safety on `.claude/agents/code-reviewer.md` and `.mcp.json` (official Playwright MCP only), and ensure `US-05` LLM integration never leaks secrets or trusts unvalidated LLM output.
- **Key prompt(s):** *"Review .claude/agents/code-reviewer.md, .mcp.json, and server/src/services/triage-service.ts for tool-permission risks, secret handling, timeout bounds, and Zod validation of LLM JSON."*
- **What the agent did:** Configured `.mcp.json` exclusively with Microsoft's official `@playwright/mcp@latest`, restricted `code-reviewer` to `Read, Grep, Glob, Bash` (no `Edit`/`Write`), gated `POST /api/requests/triage` behind `requireAuth` (`401`), enforced a `4.5 s` `AbortController` timeout, and validated every LLM JSON response through `triageLlmResponseSchema` (rejecting hallucinated categories as `503`).
- **What I checked:** Confirmed `.env.example` holds placeholder `LLM_API_KEY=""` only, verified `triage.test.ts` explicitly tests hallucinated LLM output (`"spaceship_repair"`) returning `503`, and confirmed GitHub Actions CI passes on PR #6 and PR #7.
- **What was wrong / what I changed:** Added an explicit `< 200 characters` guidance in the LLM system prompt plus safe 240-char truncation in `triage-service.ts` so valid LLM responses are not dropped as `503` due to verbose explanations.
- **What I learned:** Treat both MCP servers and LLM outputs as untrusted boundaries — apply least-privilege tool allowlists to agents and strict schema validation to every model response.

### 2026-12-03 – Lab 07: Prompt-Injection Defense & CLAUDE.md Security Rules
- **Goal:** Analyse `Instructor/demos/prompt-injection-demo/` for Part D, add prompt-injection rules to `CLAUDE.md`, and verify Semgrep SAST runs cleanly in GitHub Actions CI.
- **Key prompt(s):** *"Document the prompt-injection demo attack vector in docs/security-report.md and expand CLAUDE.md Security rules."*
- **What the agent did:** Added Part D prompt-injection analysis to `docs/security-report.md` and expanded `CLAUDE.md` `## Security rules` with strict data-vs-instruction boundaries and HTTPS-only external URL rules.
- **What I checked:** Confirmed `CLAUDE.md` stayed concise (< 90 lines) and verified GitHub Actions ran both `test` and `security` (Semgrep) jobs cleanly on PR #12.
- **What was wrong / what I changed:** Made sure `server/src/app.ts` never reflects stack traces or internal errors to clients and strips `X-Powered-By`.
- **What I learned:** Hidden HTML comments in READMEs or GitHub issues can hijack coding agents in auto-accept mode — human review and read-only subagents are essential defenses.

### 2026-12-03 – Lab 08: MVP Feedback Closure (#9, #10) & UX Review
- **Goal:** Close the remaining Session 6 `mvp-feedback` issues (#9 global KPIs, #10 US-06 duplicate room warning) and verify UX clarity with overflow copy.
- **Key prompt(s):** *"Update RequestForm.tsx duplicate warning to show 'and N more' when 3+ active requests match a room, and update docs/review-comparison.md."*
- **What the agent did:** Added `"and ${duplicateRoomRequests.length - 2} more"` overflow copy, documented human UX findings (`A 304` vs `A-304` room normalization) in `docs/review-comparison.md`, and closed Issues #9 & #10 via PR #13.
- **What I checked:** Verified US-06 warning renders cleanly with 1, 2, and 3+ matching active tickets while ignoring `resolved` tickets.
- **What was wrong / what I changed:** Added human review feedback noting `README.md` endpoint documentation and Vietnamese dorm room-code variants that AI review missed.
- **What I learned:** Human reviewers catch product/user-context nuances that static diffs alone cannot tell an AI reviewer.

### 2026-12-03 – Lab 09: Runbook, Blameless Postmortem & Demo Day Run-Sheet
- **Goal:** Author operational documentation (`docs/runbook.md`, `docs/postmortem-drill.md`) and coordinate the 8-slide Demo Day outline and backup plan (`docs/demo-day-slides.md`).
- **Key prompt(s):** *"Write docs/runbook.md (deploy, rollback, env vars, known alerts), docs/postmortem-drill.md (blameless timeline + action items), and an 8-slide Demo Day outline with run-sheet."*
- **What the agent did:** Created all three operational markdown documents following the course templates and updated `README.md` with the complete REST API and deployment overview.
- **What I checked:** Verified every environment variable in `.env.example` matches `docs/runbook.md` and `render.yaml`, and confirmed zero real credentials appear anywhere in docs.
- **What was wrong / what I changed:** Added an explicit Render free-tier cold-start warm-up note and offline recorded-video backup plan to the Demo Day run-sheet so network or sleep delays won't derail our 7-minute demo.
- **What I learned:** Good runbooks and blameless postmortems focus on reproducible commands, concrete signals, and preventive action items rather than blaming individuals.

---

## Final reflection (Session 10, ~1 page)

> **Draft for the log owner to review and personalize before submission.** This draft is based on the work recorded above.

My responsibilities shifted from security and DevOps to product and specification work. Across both roles, I learned that the best agent output depends on the quality of the boundaries around it. The project commands and read-only reviewer helped repeat safe workflows, while the security work made us check server-side authorization, external URLs, logs, and prompt-injection risks instead of assuming the model would handle them correctly.

One useful human-review example was room-code normalization. The warning handled the standard `A-304` form, but students may type `A 304`. That detail is small in code and important in the dorm context; an automated review focused on the diff did not supply that user knowledge. Writing the runbook and postmortem also changed how I think about operations. We used `/health`, request IDs, and sanitized logs to identify a database configuration problem during the drill, and then recorded concrete recovery steps rather than blaming a person.

The next improvement I would make is to validate the product with real residents and staff before deciding on notifications or photo uploads. The current project records the team's observations and test evidence, but it does not include a user study or verified production URL. For a future project, I would combine the structured spec and automated checks with early user feedback, and I would schedule deployment verification before the final demo week.

I expect AI agents to make routine coding and documentation faster, but to increase the value of engineers who can judge trust boundaries, ask users the right questions, and investigate production failures calmly. The skills I want to carry forward are security reasoning, clear product language, and turning incident evidence into useful operational steps. I would keep the prompt-injection and incident-drill exercises because they made it clear that agent output and external text are both untrusted inputs. I would add a short, earlier validation session with actual dorm residents and staff so we can test whether the problem and proposed workflow match their experience.
