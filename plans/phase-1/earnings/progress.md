# Phase 1, earnings: progress

| Item | Kind | Status | Owner |
|---|---|---|---|
| W1 Backend project, models and test data | standard | done | earnings |
| W2 FIFO and the headline report | risky | done | earnings |
| W3 App shell and headline figures | standard | done | earnings_ui |
| W4 Verification | standard | done | earnings_verify |

## Acceptance

"Expected figures" means the section of that name in [../plan.md](../plan.md).

### W1
- [x] `uv run --directory backend python manage.py migrate`, then `seed`, works on a clean checkout
- [x] The database holds 2 products, 2 marketplaces, 3 receipts and 3 sales, with money in kopecks
- [x] A second `seed` changes nothing; `seed --reset` restores the original rows after a change
- [x] `git status` doesn't list the database, virtual environment or `node_modules`

### W2
- [x] Test: the 05.12 sale consumes 1 unit at 800 ₽ and 1 at 1,000 ₽; the 06.12 sale 1 at 1,000 ₽
- [x] Test: a receipt covers a sale on the same day, and never a sale on an earlier day
- [x] Test: an added receipt (02.12, Product A, 1 × 500 ₽) changes COGS to 3,500 ₽ after a rebuild
- [x] Test: totals, expenses by type and stock value equal Expected figures exactly
- [x] Rebuilding one product leaves the other product's allocations untouched
- [x] With no data, the report returns zeros and a `null` margin
- [x] `manage.py spectacular` produces a schema without errors, with a typed response

### W3
- [x] The headline figures and the money breakdown equal Expected figures
- [x] With no sales, the screen shows an empty state and a margin of "—", not `NaN` or 0%
- [x] With the backend stopped, an error with a retry button appears, and retry works once it's back
- [x] Switching language changes all text, numbers and dates at once and survives a reload
- [x] Removing a key from `ru.ts` fails the type check

### W4
- [x] Every gate passes
- [x] Following the README from its first command gives a working app with the test data
- [x] The screen was checked in English and Russian, with results in the Log

## Log

- 2026-12-17: plan written. Nothing has started.
- 2026-12-17: W1 and W2 claimed together because seed needs the FIFO write path. Earnings holds
  the app files. The baseline at `D:\Temp\phase-1-90aa16d7\unit-01-earnings-pre` has no app
  files. Initialized Git as planned. W1 is listed as standard, but its migration and seed
  lifecycle are included in W2's high-depth review. Dates follow the 2026 planning assumption.
- 2026-12-17: W1 done. Fresh `migrate`, `seed`, repeated `seed` and `seed --reset` after adding the
  2 Dec receipt all succeeded. Verified 2 products, 2 marketplaces, 3 receipts, 3 sales and
  4 allocations before and after reset. SQLite reports IMMEDIATE and the quantity and money
  constraints. Git status and check-ignore confirmed exclusions for SQLite, .venv, node_modules
  and dist.
- 2026-12-17: W2 done. Django client GET /api/report/ returned 200 with zeros and null margin
  before seed. After seed, revenue/COGS/expenses/profit/stock in kopecks were
  690000/400000/129000/161000/280000. Adding the 2 Dec receipt gave 350000 COGS, 211000
  profit and 380000 stock before reset. Checked tie order on shuffled same-day rows. Seven
  tests passed, including rollback for the 4 Dec sale, shared FIFO, expense totals and full
  Product B allocation equality. `spectacular --validate --fail-on-warn` passed.
- 2026-12-17: Independent high-depth review passed. Strengthened the untouched product test to
  compare all allocation fields per review. Replaced a dict constructor flagged by Ruff C408.
  Final backend test, lint and format checks passed (17 Python files). Backend type check and
  frontend test, lint and format gates are absent. Frontend type check awaits W3. Build and live
  browser checks belong to W4. No harness issues for W1 or W2.
- 2026-12-17: Handoff for W3. Start with `backend/analytics/serializers.py` and generate types
  before consuming GET /api/report/. Margin is a fraction or null. Use totals.sale_count for
  empty state and stock_as_of for the header. The database holds only sample data. No servers
  are running from this slice. No open decisions or new shared-file claims.
- 2026-12-17: W3 done. Generated types from the validated schema before writing consumers.
  Reviewed frontend and README changes against the no-HEAD Git baseline using intent-to-add.
  Backend tests (7), lint, format and frontend type check passed. Removing the Russian retry
  key in memory produced the required missing-property error. Backend type check and frontend
  test, lint and format gates are absent. Build belongs to W4.
- 2026-12-17: Chromium smoke check with Vite and Django. With Django stopped, Try again
  appeared and recovered after startup. On seeded data both languages showed 6,900 revenue,
  4,000 COGS, 1,290 expenses (690, 270, 330), 1,610 profit, 23.3% margin and 2,800 stock.
  Switching EN to RU changed title, text, 7 Dec 2026 to 07.12.2026 and number formatting,
  persisting on reload at 360px. No horizontal overflow. Intercepted empty and zero-revenue
  loss responses showed a dash for margin, with the no-sales message only on the empty one.
- 2026-12-17: Harness issue resolved. npm rejected TypeScript 6 because openapi-typescript
  requires 5.x. Installed and locked TypeScript 5.9 without overriding peer checks.
- 2026-12-17: Handoff for W4. Follow README.md on fresh data and run all gates. No open
  decisions, new claims or running servers. The existing sample database remains intact.
  See frontend/src/App.tsx and frontend/src/api/client.ts for the report. The live smoke
  check used locally installed Playwright and temporary screenshots outside the repository.
- 2026-12-17: W4 done. All six gates passed, including both builds. Seven Django tests
  passed, Ruff lint and format passed, no migrations were pending, and TypeScript and Vite
  passed. The backend type check and frontend test, lint and format gates are absent.
- 2026-12-17: Ran the README from migrate through npm run dev in a disposable copy of the
  app files listed by Git, with no database, virtual environment or node_modules. The Vite
  proxy and Chromium showed three sales despite four allocations. In both languages the
  report showed 6,900 ₽ revenue, 4,000 ₽ COGS, 1,290 ₽ expenses (690, 270, 330), 1,610 ₽
  profit, 23.3% margin and 2,800 ₽ stock. Russian labels, 23,3 % and 07.12.2026 persisted
  after reload. Checked the screenshots and API. Verified IMMEDIATE mode in settings,
  atomic rebuilds in services.py and rollback in the passing tests. Both servers stopped.
- 2026-12-17: Harness warning. uv automatically copied packages when it could not hardlink
  to the temporary drive. Installation succeeded without changing the instructions.
- 2026-12-17: Harness cleanup. Policy blocked recursive removal of the temporary
  `D:\Temp\phase-1-90aa16d7\earnings-first-run` copy. It remains outside the workspace.
- 2026-12-17: Handoff for close-out. Inspect README.md, backend/analytics/reports.py and
  frontend/src/App.tsx against the unit-01-earnings-pre snapshot and Git intent-to-add diff.
  No new decisions or claims. The workspace sample database remains intact.
- 2026-12-17: Earnings close-out done. Reviewed the no-HEAD intent-to-add diff against
  the empty app baseline in unit-01-earnings-pre. Four independent simplification passes
  covered reuse, clarity, efficiency and placement. Shared the language dictionary lookup
  and restricted FIFO inputs to id, date and quantity. Independent high-depth correctness
  and acceptance reviews passed. Costs are grouped by sale before joining, and product
  writes and rebuilds remain atomic with SQLite IMMEDIATE. No test assertions changed.
- 2026-12-17: Seven Django tests, Ruff lint and format, migration drift check, TypeScript
  and Vite build passed. Backend type check and frontend test, lint and format are absent.
  Chromium showed three sales, 6,900 ₽ revenue, 4,000 ₽ COGS, 1,290 ₽ expenses (690, 270,
  330), 1,610 ₽ profit, 23.3% margin and 2,800 ₽ stock in English and Russian. Verified
  language persistence, a simulated 503 and retry, empty sales with stock and a margin
  dash, and a delayed failure after cancellation that left the fresh report visible.
- 2026-12-17: Harness issue resolved. Used the installed Python Playwright and an absolute
  virtual environment interpreter path after Windows could not launch the relative path.
- 2026-12-17: Handoff for tracing W1. Start with analytics/reports.py, serializers.py
  and views.py, then regenerate the API types. Keep sale-level aggregation and include
  full FIFO history for period reports. The sample data is unchanged, both servers stopped
  and all earnings files are ready to pass to tracing. No blockers or new assumptions.
