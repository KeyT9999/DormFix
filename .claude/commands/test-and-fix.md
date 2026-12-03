---
description: Run lint and the Vitest/Supertest/RTL test suite, fix failures in source code only (never in tests), and repeat up to 3 times.
argument-hint: [optional workspace or test file path]
---
Run `npm run lint` and then run tests:
- If `$ARGUMENTS` is provided, run `npx --workspace=server vitest run $ARGUMENTS` (or `npx --workspace=client vitest run $ARGUMENTS` if the path starts with `client/`).
- Otherwise run `npm test`.

If lint and all tests pass, reply with a concise one-line summary (pass count and duration) and stop.

If any test fails:
1. Summarise each failure in one line: `<test name> -> <root cause>`.
2. Fix ONLY application source code under `server/src/` or `client/src/` (excluding `*.test.*`).
   - **Hard rule:** Do NOT edit files under `server/tests/`, `client/src/tests/`, or `e2e/`.
   - Do NOT weaken assertions, skip tests (`it.skip`), or hard-code test inputs.
   - If you believe a test is genuinely wrong, stop immediately and explain why before touching anything.
3. Re-run `npm run lint` and the failing tests. Repeat at most 3 iterations.

Finish with:
- A markdown table of failures and root-cause fixes
- Exact list of source files modified
- Any remaining failures that require human decision
