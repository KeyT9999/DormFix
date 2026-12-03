# AI Engineering Log – Võ Đình Hoàng (DormFix)

> Individual. File: `logs/vo-dinh-hoang.md` · Student ID: `DE190218` · Role: Product/Spec owner

### 2026-12-03 – US-02: Verify acceptance criteria & UX flow for authentication
- **Goal:** Pair on `US-02` to make sure both PRD acceptance criteria are strictly satisfied (salted password hash + session token on register; HTTP `403 { "error": "Forbidden" }` when another student edits/deletes a ticket) and the UI stays clear for logged-out visitors.
- **Key prompt(s):** *"Check US-02 acceptance criteria in docs/PRD.md against the planned UI and API behavior. Keep out-of-scope features (password reset, OAuth) out of the implementation."*
- **What the agent did:** Built `AuthPanel.tsx` with Sign In / Register tabs, automatic `reporter` pre-fill from the logged-in user, read-only state on cards owned by other residents, and automated integration tests verifying AC1 and AC2 directly against SQLite.
- **What I checked:** Reviewed `docs/notes/us-02.md` against `docs/PRD.md`, checked the exact error contract (`400` for `< 8` char password, `401` for unauthenticated `POST`, `403 { "error": "Forbidden" }` for non-owner `PUT`/`DELETE`, `409` for duplicate email), and verified `npm run build` + `npm test`.
- **What was wrong / what I changed:** Cut scope during planning when checking if we needed separate `/login` and `/register` routes with React Router — kept a compact `AuthPanel` on the main page so we avoided installing a routing library not yet needed in Session 3.
- **What I learned:** Cutting unrequested UI/routing scope during Plan Mode keeps the PR small enough for teammates to review every line thoroughly.

---

## Final reflection (Session 10, ~1 page)
*(To be completed in Session 10.)*
