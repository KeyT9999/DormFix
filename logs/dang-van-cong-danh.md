# AI Engineering Log – Đặng Văn Công Danh (DormFix)

> Individual. File: `logs/dang-van-cong-danh.md` · Student ID: `DE180814` · Role: QA/Test lead

### 2026-12-03 – US-03: Filter and search maintenance requests
- **Goal:** Implement server-backed filtering (`status`, `category`) and case-insensitive search (`q`) across `room`, `title`, and `description`, plus automated tests verifying both `US-03` acceptance criteria including `< 500 ms` latency over 20 seeded requests.
- **Key prompt(s):** *"Implement US-03 from docs/PRD.md following CLAUDE.md. Extend GET /api/requests with status, category, and q filters, add a responsive SearchFilterBar component, and write automated tests seeding 20 requests across blocks A and B to assert < 500 ms search latency."*
- **What the agent did:** Wrote the step-by-step plan in `docs/notes/us-03.md`, extended `requestQuerySchema` and `listRequests()` in `server/`, created `SearchFilterBar.tsx` wired to debounced API queries in `RequestsPage.tsx`, and added `server/tests/requests-search.test.ts` on branch `feat/us-03-filter-search`.
- **What I checked:** Ran `npm run lint`, `npm run build`, and `npm test` (`requests-search.test.ts` + `requests-api.test.ts`). Verified exact match counts for `status=open` and `q=a-304` (matching room, title, and lowercase description) and confirmed search response time stayed well under 500 ms.
- **What was wrong / what I changed:** Caught a state-sync bug in `RequestsPage.tsx`: after changing a card's status from `open` to `resolved` while viewing the `open` tab, optimistic local state left the `resolved` card inside the `open` list. Changed `handleCreate`, `handleUpdate`, and `handleQuickStatus` to call `await loadRequests()` so the list always matches active filters.
- **What I learned:** Testing mutations *while filters are active* exposes stale client-state bugs that happy-path testing on an unfiltered list completely misses.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
