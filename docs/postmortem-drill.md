# Postmortem – Production Database Connection Outage (Incident Drill, Blameless)

- **Date / duration:** 2026-12-03 · 14 minutes *(Session 9 Incident Drill — update timestamps if re-run live in class)*
- **Severity:** **SEV1** (all `/api/requests` reads and writes returned HTTP 500/503)
- **Detected by:** Health check monitor (`GET /health` → HTTP `503`) and structured Pino JSON logs (`"level":50`)
- **Incident team:** Incident lead: Trần Kim Thắng · Investigators: Đặng Văn Công Danh, Võ Đình Hoàng · Communicator & Scribe: Phan Thanh Tài

## Summary
During the Session 9 production incident drill, DormFix's backend began failing all maintenance-request queries with HTTP `500`/`503` after a misconfigured `DATABASE_URL` (missing `?sslmode=require` and wrong host credential) was injected into the hosting environment. By inspecting `GET /health` (`503 { "status": "error", "db": "unreachable" }`) and filtering Pino JSON logs by `"level":50` and `requestId`, the team isolated the database connection failure, restored the valid `DATABASE_URL` secret, and confirmed full recovery within 14 minutes with zero data loss.

## Timeline
| Time | Event |
|------|-------|
| 10:02 | Fault injected in production environment (`DATABASE_URL` misconfigured). |
| 10:04 | User/drill check hits `https://<backend>/api/requests` → receives HTTP `500 { "error": "Internal error", "requestId": "..." }`. |
| 10:05 | Incident acknowledged; Communicator posts initial status update in class channel. |
| 10:06 | Investigator checks `GET /health` → returns HTTP `503 { "status": "error", "db": "unreachable" }`, immediately narrowing blast radius to DB connectivity. |
| 10:09 | Filtered Render JSON logs (`"level":50`), sanitized secrets, and passed last 50 log lines + `/health` output to coding agent to rank top 3 root causes. |
| 10:12 | Confirmed `PrismaClientInitializationError` (SSL required / invalid host) in logs; mitigated by restoring valid Neon PostgreSQL `DATABASE_URL` and triggering redeploy. |
| 10:16 | `GET /health` returns HTTP `200 { "status": "ok", "db": "ok" }`; full Register → Create → Reload → Delete flow verified on mobile phone. Incident closed. |

## Root cause
An invalid `DATABASE_URL` environment configuration caused Prisma's PostgreSQL connection pool to fail authentication/TLS handshake (`PrismaClientInitializationError`), preventing every database-backed endpoint from responding.

## How we diagnosed it
- **`GET /health` probe:** Immediately distinguished a DB outage (`503 db: "unreachable"`) from a frontend/CORS issue.
- **Structured Pino JSON logs:** Filtering by `"level":50` and correlating the client's `requestId` surfaced the exact Prisma stack trace on the server while keeping the client error message clean (`{ "error": "Internal error", "requestId": "..." }`).
- **Agent usage (evidence-based, secrets redacted):** We stripped credentials before pasting logs; the agent ranked (1) invalid/missing SSL `DATABASE_URL`, (2) paused free-tier PostgreSQL instance, and (3) unapplied Prisma schema migration — #1 matched our Render env diff immediately.

## Fix
Restored the verified Neon PostgreSQL `DATABASE_URL` (with `?sslmode=require`) in Render's environment dashboard and redeployed the service.

## Action items
| Action | Owner | Due |
|--------|-------|-----|
| Document `DATABASE_URL` SSL requirement and `503` recovery steps in `docs/runbook.md` | Trần Kim Thắng (`DE180020`) | Done (PR #14) |
| Add automated test in `server/tests/health-logging.test.ts` verifying `GET /health` returns `503` on DB failure and `validateEnv()` fails fast | Võ Đình Hoàng (`DE190218`) | Done (PR #14) |
| Warm up `GET /health` 5 minutes before Demo Day and keep recorded backup video ready | Phan Thanh Tài (`DE190491`) | Before Session 10 |
| Verify Neon/Supabase DB stays active and test rollback button once before Demo Day | Đặng Văn Công Danh (`DE180814`) | Before Session 10 |
