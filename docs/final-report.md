# DormFix - Final Project Report

**Course:** Course 4 - The Modern AI Software Developer
**Milestone:** M4 - Demo Day
**Report date:** 2026-12-10
**Repository evidence reviewed:** `main` at `90797bd` (2026-12-03)

> This report summarizes the evidence checked into the repository. The production URLs, a production app screenshot, the release tag, and each member's final reflection still need owner confirmation; see [Session 10 handoff](session10-handoff.md).

## 1. Problem and users

DormFix is for university dorm residents who need repairs and dorm staff who coordinate them. The team's problem statement records that residents currently report broken air conditioners, outlets, drains, or Wi-Fi in busy chat groups or paper logs. Reports can be buried, roommates can file duplicates, and residents have little visibility into repair progress. The M0 statement cites informal checks with students and recurring waits of 3-7 days without a status update; it does not include a formal survey or a measured baseline.

The product goal is to give residents a structured request and a visible status trail, while giving staff one place to triage requests and post technician updates. The initial scope and acceptance criteria are in [the PRD](PRD.md) and [the problem statement](problem-statement.md).

## 2. Solution

The delivered application covers the five Must stories and the additional duplicate-room warning:

- **US-01:** create, view, edit, and delete maintenance requests.
- **US-02:** register and sign in; enforce owner-only changes on the server, with staff access controlled by an invite code.
- **US-03:** filter by status/category and search by room, title, or description.
- **US-04:** let staff add technician comments and update request status.
- **US-05:** suggest a category and priority from an issue description, with a deterministic fallback when the optional external LLM is unavailable.
- **US-06:** warn about active requests for the same room. The app also provides a global request summary for dashboard KPIs.

The current [Demo Day PDF](demo-day.pdf) shows the planned end-to-end flow and architecture. No product screenshot is committed, so a screenshot from the verified production app still needs to be added before final submission; the slide flow is not a substitute for that screenshot.

## 3. Architecture

```mermaid
flowchart LR
  U[Resident or staff browser] --> F[React 19 + Vite + TypeScript]
  F -->|REST / VITE_API_URL| A[Express + TypeScript + Zod API]
  A --> P[Prisma ORM]
  P --> L[(SQLite for local/test)]
  P --> D[(PostgreSQL configured for production)]
  A -. optional HTTPS triage .-> X[OpenAI-compatible LLM]
  A -. rules fallback .-> T[Deterministic triage]
  F -. intended host .-> V[Vercel]
  A -. intended host .-> R[Render]
```

The frontend uses React, Vite, TypeScript, and plain CSS. The API uses Express, TypeScript, and Zod, with Prisma as the persistence layer. SQLite is retained for local development and automated tests; a PostgreSQL schema and Render/Vercel configuration are checked in for production. `LLM_API_KEY` is optional, and the triage service requires HTTPS for an external LLM URL. Hosting configuration is present, but the production services and URLs are not recorded or verified in this repository.

## 4. AI-native workflow

The repository's `CLAUDE.md` defines the project conventions, security rules, and review workflow. The team also checked in:

- `/new-endpoint` to plan and scaffold the schema-service-route flow with tests first.
- `/test-and-fix` to run a bounded fix loop without editing test assertions.
- A read-only `code-reviewer` subagent with no `Edit` or `Write` permission.
- A project Playwright MCP configuration for browser-based checks.

The logs describe using plans, small story branches, failing tests before implementation, and human review before merging. A useful example was the reviewer catching regex word-boundary collisions and an async triage race; the team added regression coverage and fixed the source. Human review also caught a room-code UX issue (`A 304` versus `A-304`) that mechanical review did not identify. The extension design and safety boundaries are documented in [automations.md](automations.md).

## 5. Quality

The latest checked-in Session 9 record reports **41 unit/API/component tests**, **3 Playwright E2E specs**, and green GitHub Actions `test` and `security` jobs on PR #14. The security report records Semgrep at **0 findings across 261 rules and 75 files** after remediation. These are results recorded on 2026-12-03; the suites and scan were not re-run while preparing this report.

The security work documented for the release candidate includes server-side staff invite validation, ownership checks, security headers, a 32 KB JSON body cap, rate limits on auth/triage, upgrading Zod to 4.6.7, requiring HTTPS for external LLM requests, and pinning GitHub Actions to full commit SHAs. The 2026-12-03 dependency audit also recorded seven development-tool advisories as non-runtime findings; see [security-report.md](security-report.md) for the recorded triage and scope.

## 6. Deployment and operations

The repository includes `render.yaml`, Vercel configuration, environment validation, a database-backed `/health` endpoint, Pino JSON request logs with request IDs, a [runbook](runbook.md), and an [incident drill postmortem](postmortem-drill.md). The postmortem records a simulated drill in which a bad PostgreSQL `DATABASE_URL` caused database-backed endpoints to fail. The team reports identifying the database connection problem through `/health` and correlated logs, restoring the connection string, and confirming recovery in 14 minutes without data loss.

**Production status:** no real frontend URL or backend URL is recorded in the checked-in README, and this report does not claim the app is currently live. The README contains deployment instructions but no verified host. Before presenting a live demo, deploy using the team's own Render/Vercel/database accounts, verify `/health`, and exercise the main flow on a phone. Record the actual URLs and deployment evidence here and in `README.md`.

## 7. Team contribution

The table combines the role rotation, individual engineering logs, and pair assignments stated in the PR descriptions. Pull requests are linked as shared evidence; GitHub's PR author is the repository account, so the links alone do not establish individual authorship or review credit.

| Member | Roles | Recorded work and evidence |
|---|---|---|
| Trần Kim Thắng (`DE180020`) | Tech lead (S1-S5); Security & DevOps lead (S6-S10) | Paired on auth/ownership (`[PR #2](https://github.com/KeyT9999/DormFix/pull/2)`); AI triage and agent review (`[PR #6](https://github.com/KeyT9999/DormFix/pull/6)`, `[PR #7](https://github.com/KeyT9999/DormFix/pull/7)`); security fixes (`[PR #12](https://github.com/KeyT9999/DormFix/pull/12)`); production configuration and operations (`[PR #14](https://github.com/KeyT9999/DormFix/pull/14)`). |
| Võ Đình Hoàng (`DE190218`) | Product/Spec owner (S1-S5); QA/Test lead (S6-S10) | Paired on auth acceptance criteria (`[PR #2](https://github.com/KeyT9999/DormFix/pull/2)`); contributed component, security, regression, and health-check tests; recorded test-gap and health-check work in the individual log; participated in the shared review/testing work for `[PR #13](https://github.com/KeyT9999/DormFix/pull/13)` and `[PR #14](https://github.com/KeyT9999/DormFix/pull/14)`. |
| Đặng Văn Công Danh (`DE180814`) | QA/Test lead (S1-S5); Tech lead (S6-S10) | Paired on search/filter (`[PR #3](https://github.com/KeyT9999/DormFix/pull/3)`); recorded KPI query optimization, duplicate-warning review, regression/E2E work, and deployment preparation (`[PR #13](https://github.com/KeyT9999/DormFix/pull/13)`, `[PR #14](https://github.com/KeyT9999/DormFix/pull/14)`). |
| Phan Thanh Tài (`DE190491`) | Security & DevOps lead (S1-S5); Product/Spec owner (S6-S10) | Paired on search/filter (`[PR #3](https://github.com/KeyT9999/DormFix/pull/3)`); recorded automation/security documentation, room-code UX review, runbook, postmortem, and Demo Day run-sheet contributions (`[PR #6](https://github.com/KeyT9999/DormFix/pull/6)`, `[PR #12](https://github.com/KeyT9999/DormFix/pull/12)`, `[PR #13](https://github.com/KeyT9999/DormFix/pull/13)`, `[PR #14](https://github.com/KeyT9999/DormFix/pull/14)`). |

Reviewer responsibilities were shared. Each member should confirm their exact authored commits and reviews in GitHub before submitting individual contribution evidence.

## 8. Lessons learned and next steps

The team records three practical lessons: write the spec and tests before implementation; limit agents to the permissions needed for their task; and verify behavior with tests, scans, logs, and human review rather than relying on agent claims. For an EXE101 pilot, the proposed next work is photo uploads through signed URLs, status notifications, and a small dorm deployment with facility staff. Those ideas need validation with real users before they become commitments.

## Evidence links

- [Demo Day slides](demo-day.pdf) and [speaker run-sheet](demo-day-slides.md)
- [PRD](PRD.md), [security report](security-report.md), [runbook](runbook.md), and [incident drill postmortem](postmortem-drill.md)
- [AI Engineering Logs](../logs/)
- [GitHub repository](https://github.com/KeyT9999/DormFix)
