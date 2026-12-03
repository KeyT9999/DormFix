---
description: Scaffold a new DormFix REST endpoint following CLAUDE.md (Zod schema, pure service, thin route, and failing Supertest acceptance tests first).
argument-hint: <user-story-id and short resource/action, e.g. US-05 requests/triage>
---
Scaffold a new backend feature for DormFix: `$ARGUMENTS`.

Follow `docs/PRD.md` and `CLAUDE.md` strictly:
1. **Plan first:** Read the matching user story in `docs/PRD.md`. Propose the exact list of new/modified files and acceptance test cases, then wait for human approval before writing code.
2. **Test-first (TDD):** Write failing Vitest + Supertest tests under `server/tests/` covering every Given/When/Then acceptance criterion plus auth (`401`/`403`) and validation (`400 { "error": "..." }`) cases. Run the new test file and confirm it fails.
3. **Layered implementation:**
   - Validation schema in `server/src/schemas/` using `zod`
   - Business logic in `server/src/services/` (zero Express `req`/`res` imports)
   - Thin Express handler in `server/src/routes/` returning `{ "error": "<message>" }` on errors
   - No new dependencies without explicit approval; no hard-coded secrets (read from `process.env` and document placeholders in `.env.example`).
4. **Verify:** Run `npm run lint`, `npm run build`, and `npm test` without weakening any test assertions.
