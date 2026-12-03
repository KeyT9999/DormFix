# Bug Hunt Notes – DormFix Team (Session 8, Part B)

> Target app: `Instructor/demos/bug-hunt/` (solved in `Session08/lab08-files-to-submit/bug-hunt-solved/`).  
> Score: **5 / 5 bugs found, reproduced with failing regression tests first, fixed at root cause, verified 8 / 8 Vitest tests GREEN.**

---

## Summary Table
| Bug # | Symptom | File:line | Root cause | Time spent | Agent first guess right? |
|-------|---------|-----------|------------|------------|--------------------------|
| 1 | Page 1 never shows `"Write PRD draft"` | `src/app.js:26` | Off-by-one pagination (`start = page * limit` skips first `limit` items when `page=1`) | 3 min | Yes |
| 2 | Search `q=write` finds only 1 of 2 tasks | `src/app.js:20` | Case-sensitive `t.title.includes(req.query.q)` missed `"Write PRD draft"` | 2 min | Yes |
| 3 | `?done=false` returns 0 tasks | `src/app.js:23` | `Boolean("false")` evaluates to `true` (non-empty string in JS) | 3 min | Yes |
| 4 | User 2 deletes User 1's task | `src/app.js:46-51` | Missing `tasks[idx].ownerId !== req.userId` ownership check (`403`) on `DELETE` | 3 min | Yes |
| 5 | `tags: ["urgent"]` leaks into subsequent tasks | `src/store.js:8-10` | `Object.assign(DEFAULT_TASK, ...)` mutates singleton AND shallow spread `{ ...task }` shares `DEFAULT_TASK.tags` array reference | 6 min | **No (partially wrong on 1st guess)** — see below |

---

## Step-by-Step Method (Reproduce → Isolate → Hypothesise → Fix → Regression Test)

### Bug 1 – Missing first item on Page 1
1. **Reproduce:** `GET /api/tasks?page=1&limit=3` returned `"Buy snacks for meeting"` as `items[0]` instead of `"Write PRD draft"`. Failing test written in `tests/bugs-regression.test.js` (`Bug 1`).
2. **Isolate:** `src/app.js:26` (`const start = page * limit;`).
3. **Hypothesis:** With 1-indexed `page = 1` and `limit = 3`, `start` computes `3`, skipping indices `0, 1, 2`.
4. **Fix:** `const page = Math.max(1, Number(req.query.page || 1)); const start = (page - 1) * limit;`.
5. **Regression test:** `Bug 1` test now passes (`items[0].title === "Write PRD draft"`).

### Bug 2 – Case-sensitive search
1. **Reproduce:** `GET /api/tasks?page=1&limit=10&q=write` returned `total: 1` (`"write test plan"`), missing `"Write PRD draft"`.
2. **Isolate:** `src/app.js:20` (`t.title.includes(req.query.q)`).
3. **Hypothesis:** `String.prototype.includes` is case-sensitive.
4. **Fix:** Normalize both title and query with `.toLowerCase()`.
5. **Regression test:** `Bug 2` test now passes (`total: 2`, both titles returned).

### Bug 3 – `?done=false` returns wrong/empty results
1. **Reproduce:** `GET /api/tasks?page=1&limit=10&done=false` returned `total: 0` even though all 7 seeded tasks have `done: false`.
2. **Isolate:** `src/app.js:23` (`t.done == Boolean(req.query.done)`).
3. **Hypothesis:** Express query params are strings; `Boolean("false")` is `true`, so the filter looked for `done === true`.
4. **Fix:** Validate `rawDone` is `"true"` or `"false"` (returning `400` otherwise) and compare `t.done === (rawDone === "true")`.
5. **Regression test:** `Bug 3` test now passes (`total: 7`, all `done === false`).

### Bug 4 – Broken ownership check on `DELETE /api/tasks/:id`
1. **Reproduce:** `DELETE /api/tasks/1` with header `X-User-Id: 2` returned HTTP `204` and deleted User 1's task.
2. **Isolate:** `src/app.js:46-51` (`DELETE` route lacked the `ownerId !== req.userId` guard present on `PATCH` line 41).
3. **Hypothesis:** Missing authorization check allows any authenticated user to delete any task (IDOR).
4. **Fix:** Added `if (tasks[idx].ownerId !== req.userId) return res.status(403).json({ error: "Forbidden" });` before `tasks.splice(idx, 1)`.
5. **Regression test:** `Bug 4` test now passes (`403 { error: "Forbidden" }`).

### Bug 5 – Tag bleed across newly created tasks *(Agent's first guess was incomplete!)*
1. **Reproduce:** `POST /api/tasks` with `{ title: "Urgent task", tags: ["urgent"] }`, followed by `POST /api/tasks` with `{ title: "Normal task" }`, returned `tags: ["urgent"]` on the second task!
2. **Isolate:** `src/store.js:2, 8-10`.
3. **First guess (incomplete):** Initially replacing `Object.assign(DEFAULT_TASK, ...)` with `Object.assign({}, DEFAULT_TASK, ...)` looks like it stops mutating `DEFAULT_TASK` — **but it STILL FAILS Bug 5** because `Object.assign({}, DEFAULT_TASK)` performs a **shallow copy**, so `task.tags` still points to the shared `DEFAULT_TASK.tags` array! Pushing `...tags` still pollutes every future task.
4. **Root-cause fix:** Removed shared mutable `DEFAULT_TASK` entirely and allocated a brand-new object AND brand-new array per task:
   ```js
   const task = {
     id: nextId++,
     title,
     ownerId,
     done: false,
     tags: Array.isArray(tags) ? [...tags] : [],
   };
   ```
5. **Regression test:** All **8 / 8 tests** (`3 basic + 5 regression`) pass in `1.39s`.
