# DormFix Agent Automations (`Lab 05`)

> Committed extensions shared by the whole team (`Trần Kim Thắng`, `Võ Đình Hoàng`, `Đặng Văn Công Danh`, `Phan Thanh Tài`).

## Repeated Tasks Identified (Part A)
Across Sessions 2–4 on DormFix, we repeated four workflows more than twice:
1. Running `npm run lint` + `npm test`, diagnosing failures, fixing source code (without letting the agent weaken tests), and re-running.
2. Auditing every feature branch's `git diff main...HEAD` against `docs/PRD.md` and `CLAUDE.md` before opening a Pull Request.
3. Scaffolding a new REST endpoint with our 3-layer convention (`schemas/` → `services/` → `routes/`) and failing Supertest tests first.
4. Opening the running app (`http://localhost:5173`) in a real browser to verify UI flows and inspect screenshots after frontend edits.

We automated all four using project-scoped Claude Code extensions committed to Git.

---

## Automation 1 – `/test-and-fix` (Custom Slash Command)
**File:** `.claude/commands/test-and-fix.md`

1. **Goal:** Replaces manually running `npm run lint` and `npm test`, reading Vitest/TypeScript traces, instructing the agent *"fix the source code, do NOT edit the tests"*, and re-running after each patch.
2. **Design:**
   - **Type:** Custom slash command (`.claude/commands/test-and-fix.md`).
   - **Inputs:** Optional `$ARGUMENTS` (specific test file path such as `server/tests/triage.test.ts` or omitted to run the entire workspace suite).
   - **Outputs:** One-line pass summary, or a failure-and-fix table listing root causes, changed source files, and any unresolved issues.
   - **Tools allowed:** Standard session tools for running tests and editing application source files (`server/src/`, `client/src/`).
   - **Why a slash command:** It is an explicit, on-demand verification loop invoked by developers right after implementing a step or before pushing a PR.
3. **How to run it:**
   ```text
   /test-and-fix
   /test-and-fix server/tests/triage.test.ts
   ```
4. **Before vs. after:**
   - **Before:** ~8–12 minutes of manual back-and-forth per failure cycle, plus recurring risk of an agent editing a test assertion instead of fixing the bug.
   - **After:** ~1–2 minutes in a single capped loop (max 3 retries) with consistent root-cause tables and zero accidental test edits.
5. **Safety:**
   - Explicitly forbids modifying any file under `server/tests/`, `client/src/tests/`, or `e2e/`, forbids `it.skip` and hard-coding test inputs, and caps retries at **3 iterations** so the agent cannot enter an infinite edit loop. If a test itself appears incorrect, it must stop and ask a human.

---

## Automation 2 – `code-reviewer` (Read-Only Subagent)
**File:** `.claude/agents/code-reviewer.md`

1. **Goal:** Replaces manually copying our `Diff-reading checklist` and `CLAUDE.md` security rules into prompts before opening every Pull Request.
2. **Design:**
   - **Type:** Project-scoped Subagent (`.claude/agents/code-reviewer.md`).
   - **Inputs:** Current branch diff (`git diff main...HEAD`), `docs/PRD.md`, and `CLAUDE.md`.
   - **Outputs:** Prioritized list of findings formatted as `[HIGH|MED|LOW] file:line – problem – suggested fix`, ending with `Ready for PR: yes/no`.
   - **Tools allowed:** `Read, Grep, Glob, Bash` — intentionally **omits `Edit` and `Write`**.
   - **Why a subagent:** Runs in a fresh, isolated context window without bias from the implementation conversation, and enforces read-only review at the tool-permission level.
3. **How to run it:**
   ```text
   Use the code-reviewer subagent on my current branch before I open a PR.
   ```
4. **Before vs. after:**
   - **Before:** ~15 minutes manually checking every file for missed `401`/`403` checks, leaked fields, weak assertions, or leftover `console.log`s — easy to overlook subtle regressions when self-reviewing.
   - **After:** ~2 minutes for a structured line-by-line pre-PR audit; humans still do the final GitHub PR review, but mechanical issues are caught before the PR is even opened.
5. **Safety:**
   - **Least-privilege tool list:** `Edit` and `Write` are excluded from `tools:`, preventing the reviewer from silently mutating code. Prompt instructions also prohibit mutating Git commands (`commit`, `push`, `reset`) and require flagging any `.env`, secret, or raw SQL risk as `HIGH`.

---

## Automation 3 – `/new-endpoint` (Custom Slash Command)
**File:** `.claude/commands/new-endpoint.md`

1. **Goal:** Replaces re-explaining DormFix's 3-layer backend architecture (`schemas/` → `services/` → `routes/`) and TDD test-first requirement for every new user story.
2. **Design:**
   - **Type:** Custom slash command (`.claude/commands/new-endpoint.md`).
   - **Inputs:** `$ARGUMENTS` specifying the user story ID and resource/action (e.g., `US-05 requests/triage`).
   - **Outputs:** Plan for approval → failing Supertest spec → Zod schema, pure service, thin Express route → green `lint`/`build`/`test`.
   - **Tools allowed:** Standard session tools with mandatory plan-approval gate before writing files.
3. **How to run it:**
   ```text
   /new-endpoint US-05 requests/triage
   ```
4. **Before vs. after:**
   - **Before:** ~10 minutes per story re-prompting folder locations, Zod error format `{ "error": "..." }`, and TDD ordering; agents occasionally leaked Prisma directly into routes.
   - **After:** Consistent 3-layer scaffolding + failing tests first in ~2 minutes with zero structural drift.
5. **Safety:**
   - Enforces plan approval before file edits, bans installing unapproved dependencies, bans hard-coded secrets, and forbids weakening test assertions to achieve a green build.

---

## Automation 4 – Playwright MCP Server (Project MCP Config)
**File:** `.mcp.json`

1. **Goal:** Lets the coding agent launch a real browser against `http://localhost:5173`, verify interactive UI states (such as auto-triage suggestions, validation banners, and list updates), and capture visual screenshots without manual click-through.
2. **Design:**
   - **Type:** MCP server configuration (`.mcp.json`, project scope).
   - **Server:** Official `@playwright/mcp@latest` launched via `npx -y @playwright/mcp@latest`.
   - **Inputs/Outputs:** Browser navigation, accessible snapshot inspection, form interaction, and screenshots of live DormFix pages.
   - **Why MCP:** Gives the agent structured, role-aware browser controls directly instead of fragile shell curl scripts.
3. **How to run it:**
   After restarting Claude Code (verify with `/mcp`), prompt:
   ```text
   Start the dev server, then use Playwright MCP to open http://localhost:5173,
   test the US-05 "Suggest Category & Priority" button and request submission,
   and confirm the UI updates cleanly.
   ```
4. **Before vs. after:**
   - **Before:** Developers had to manually open localhost, register a test user, click through forms, and copy-paste console errors back into chat (~5–10 minutes per UI tweak).
   - **After:** Agent inspects live DOM state, console errors, and screenshots directly in ~1 minute.
5. **Safety:**
   - **Trusted source only:** Uses only the official Microsoft `@playwright/mcp` package (no third-party unverified MCP servers).
   - **Localhost scope:** Used strictly against local `http://localhost:5173` with isolated test data — never pointed at authenticated personal accounts or production URLs, and never fed real secrets.
