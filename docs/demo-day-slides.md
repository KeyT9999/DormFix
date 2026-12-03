# DormFix – Demo Day Slide Deck Outline (Max 8 Slides) & Run-Sheet

> Rendered 8-slide 16:9 presentation PDF: [`docs/demo-day.pdf`](./demo-day.pdf).

## Slide Outline (7 minutes total + 5 min Q&A)

1. **Slide 1 – Title & Team (`0:00–0:30`, Phan Thanh Tài)**
   - **DormFix:** Fast Dormitory Maintenance Reporting & Tracking
   - Team (4 members): Trần Kim Thắng (`DE180020`), Võ Đình Hoàng (`DE190218`), Đặng Văn Công Danh (`DE180814`), Phan Thanh Tài (`DE190491`)
2. **Slide 2 – The Problem (`0:30–1:15`, Phan Thanh Tài)**
   - University dorm residents report broken ACs, outlets, and Wi-Fi in noisy Zalo chats or paper front-desk logs → buried reports, duplicate tickets from roommates, zero repair visibility.
3. **Slide 3 – Solution & Live Architecture (`1:15–2:00`, Đặng Văn Công Danh)**
   - React + Vite + TS (Vercel) → Express + Zod + Pino + Prisma (Render) → PostgreSQL (Neon/Supabase).
   - All 5 Must stories (`US-01`..`US-05`) + `US-06` delivered (`Request`, `User`, `Comment`, AI-assisted triage).
4. **Slide 4 – Live Demo (`2:00–4:45`, Driver: Trần Kim Thắng · Narrator: Phan Thanh Tài)**
   - Live flow on public URL (mobile `375 px` + desktop): Register → US-06 duplicate room check → US-05 **Suggest Category & Priority** (`plumbing` + `urgent`) → Submit & Reload → Search (`US-03`) → Staff Technician Note (`US-04`) → Global KPIs update.
5. **Slide 5 – AI Engineering Workflow & Automations (`4:45–5:30`, Đặng Văn Công Danh)**
   - Plan → TDD → Verify workflow, `CLAUDE.md`, `.claude/commands/` (`/test-and-fix`, `/new-endpoint`), read-only `code-reviewer` subagent (caught real regex collisions & async race condition!), Playwright MCP.
6. **Slide 6 – Testing & Empirical Code Review (`5:30–6:05`, Võ Đình Hoàng)**
   - **41 automated unit/API tests** (Vitest + Supertest + RTL) + **3 Playwright E2E specs** (incl. `375 px` a11y) + Weak-Test Hunt + Lab 08 Human vs. AI review findings (`8/8` valid AI findings, `4/4` human domain catches).
7. **Slide 7 – Security & Production Operations (`6:05–6:40`, Trần Kim Thắng)**
   - 5 root-cause security fixes (blocked `staff` self-escalation, headers/32kb cap, rate limiting, `zod@4.6.7`, Semgrep SHA pinning — **0 findings across 261 rules** in CI) + `GET /health`, Pino JSON logs, Runbook & Incident Drill Postmortem.
8. **Slide 8 – Lessons Learned & Next Steps (`6:40–7:00`, All)**
   - Key lessons: spec & tests before code, least-privilege agents, human review for domain UX & security.
   - Next (EXE101): dorm pilot with photo uploads & Zalo notifications.

## Demo Day Run-Sheet & Backup Plan (Exit Ticket)
- **Live Demo Driver:** Trần Kim Thắng (`DE180020`) — warms up `GET /health` 5 minutes before slot.
- **Backup Plan if Wi-Fi / Render fails:** Pre-recorded 2.5-minute 1080p MP4 screen recording of the live deployed flow stored locally on both Trần Kim Thắng's and Đặng Văn Công Danh's laptops, plus localhost fallback (`npm run dev`).
