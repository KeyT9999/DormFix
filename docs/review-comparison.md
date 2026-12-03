# Review Comparison Report – DormFix Team (Session 8)

> Mini research question: **How does AI code review compare with human code review on our real code?**

## 1. Setup
- **PR reviewed:** [PR #13 – `feat(Lab08): global KPI summary (#9) and duplicate room warning US-06 (#10)`](https://github.com/KeyT9999/DormFix/pull/13) (`+221 / -58` lines across 10 files)
- **Human reviewers:** Đặng Văn Công Danh (`DE180814`), Võ Đình Hoàng (`DE190218`), Phan Thanh Tài (`DE190491`), Trần Kim Thắng (`DE180020`); **time spent:** ~18 minutes
- **AI reviewer:** DormFix read-only `code-reviewer` subagent (Lab 08 Part A prompt against `git diff main...HEAD` + Issues #9/#10 acceptance criteria); **time spent:** ~2 minutes

## 2. Results
| # | Comment summary | Category | Found by | Valid? | Severity |
|---|-----------------|----------|----------|--------|----------|
| 1 | `RequestsPage.tsx:214` passes filtered `requests` into `RequestForm` (`existingRequests={requests}`), so US-06 duplicate room warning misses active tickets when status/search filter is active | `correctness` | **Both** | **Y** | **H** |
| 2 | `RequestForm.tsx:281` `slice(0, 2)` drops 3rd+ duplicate titles without an `"and N more"` suffix | `ux` | **AI** | **Y** | **M** |
| 3 | `request-service.ts:48` runs 4 separate `prisma.request.count()` queries instead of one atomic `prisma.request.groupBy()` | `performance` | **AI** | **Y** | **M** |
| 4 | `RequestsPage.tsx:101` calls `loadSummary()` inside `loadRequests()`, firing needless summary requests on every filter/search change | `performance` | **Both** | **Y** | **M** |
| 5 | `RequestsPage.tsx:88` initializes `summary` to all zeros and silently swallows fetch errors, showing `0/0/0/0` above a populated list on failure | `ux` | **AI** | **Y** | **L** |
| 6 | `RequestForm.test.tsx:177` claims "non-blocking" US-06 test without submitting the form or asserting `onCreate` is called | `tests` | **AI** | **Y** | **M** |
| 7 | `summary.test.ts:16` omits empty-DB test and `in_progress + urgent` fixture (broken `status: 'open'` query would still pass) | `tests` | **AI** | **Y** | **M** |
| 8 | `RequestsPage.tsx:203` lacks page-level integration test for KPI stability under active filters | `tests` | **AI** | **Y** (deferred to follow-up) | **L** |
| 9 | Dorm UX check: Vietnamese dorm residents often enter room codes with spaces/dots (`A 304` vs `A-304`) — consider normalizing room codes in a future UX story | `ux` | **Human** | **Y** | **L** |
| 10 | API documentation: `README.md` REST table should document `GET /api/requests/summary` | `docs` | **Human** | **Y** | **L** |

## 3. Summary numbers
- **Human comments:** **4** (valid: **4 / 4** = 100%) · **AI comments:** **8** (valid: **8 / 8** = 100%, 7 actionable immediately + 1 lower-priority) · **Overlap:** **2** (#1 and #4)
- **Categories where humans were better:** Domain/user-context UX (`A 304` vs `A-304` real student input habits) and project documentation consistency (`README.md` endpoint table).
- **Categories where AI was better:** Mechanical cross-file query performance (`4x count()` → single `groupBy()`), test-assertion coverage gaps (spotting missing `in_progress + urgent` and unasserted `onCreate`), and copy edge cases (`slice(0, 2)` overflow text).

## 4. Examples
- **One comment AI made that humans missed:**
  > *"`[tests] server/tests/summary.test.ts:16` – Only a single seeded scenario is tested, with no `in_progress` + `urgent` request and no empty-database check – Because the only active urgent record has `status: 'open'`, a broken query counting only `{ priority: 'urgent', status: 'open' }` would still pass this test."*
- **One comment humans made that AI missed:**
  > *"`[ux] client/src/components/RequestForm.tsx:206` – Real FPT dorm students frequently type `A 304` or `A304` instead of `A-304`; exact trimmed lowercase matching misses those variants unless we normalize separators."*
- **One AI suggestion we chose to scope/defer (trade-off):**
  > *"`[ux] RequestsPage.tsx:88` – Changing `summary` to `RequestSummary | null` and adding retry banners was valid in theory, but added UI flicker for a fast local endpoint; we kept zero-flicker initial state and prioritized the 5 higher-impact fixes (#1, #2, #3, #4, #6, #7)."*

## 5. Our heuristics for trusting AI review (4 data-backed rules)
1. **Trust AI first for mechanical defects and test gaps:** AI reliably catches N+1/redundant queries (`4x count()` → `groupBy()`), missing boundary fixtures (`empty DB`, `in_progress + urgent`), and unasserted mocks in under 2 minutes.
2. **Always pair AI with human domain review:** AI cannot know local user habits (like Vietnamese dorm room formatting) or whether an architectural change matches the team's 7-week scope budget.
3. **Never auto-apply every AI suggestion blindly:** Judge each AI finding for severity vs. scope trade-off (we fixed 6 high/medium findings immediately and intentionally deferred 2 low-severity polish items).
4. **Feed the exact PRD acceptance criteria into the AI prompt:** Including Issues #9 and #10 criteria directly in the prompt yielded 0 false positives (8/8 valid findings) compared to vague "review my code" prompts.
