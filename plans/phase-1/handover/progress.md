# Phase 1, handover: progress

| Item | Kind | Status | Owner |
|---|---|---|---|
| W1 READMEs | mechanical | done | handover_docs |
| W2 Final walkthrough | standard | done | handover_walk |

## Acceptance

"Expected figures" means the section of that name in [../plan.md](../plan.md).

### W1
- [x] Both READMEs give the same instructions and link to each other
- [x] They name the files that hold the SQL report, the FIFO function and the tests

### W2
- [x] Every gate passes
- [x] Following the README from its first command gives a working app with the test data
- [x] Each functional requirement in `docs/task.md` was checked, with results in the Log
- [x] The walk covered both views, the panel, the period filter, both forms and their error states, in
      English and Russian
- [x] The database is back to the test data

## Log

- 2026-12-17: plan written. Nothing has started.
- 2026-12-17: W1 done. Checked the no-HEAD intent-to-add diff against
  `D:\Temp\phase-1-90aa16d7\unit-04-handover-pre`. Reviewed the two guides together.
  Verified all seven commands match, all local links resolve, and both versions use the
  same amounts and form inputs. Checked 13 interface labels per language against the
  dictionaries. Linked `reports.py`, `fifo.py` and `tests.py` directly from both guides.
- 2026-12-17: Used a separate in-memory SQLite database and Django client to check
  the sample, 5 December totals, all three 409 rejections with unchanged rows, expense
  estimates and the successful sale and receipt examples. The 8 December sale gave
  1,835 ₽ profit and 1,800 ₽ stock. Plain seed preserved it, reset restored the sample.
  The 2 December receipt gave 2,110 ₽ profit and 3,800 ₽ stock. Workspace database
  SHA-256 unchanged. No new assumptions or claims.
- 2026-12-17: All four non-build gates passed. Django ran 21 tests. Ruff lint and
  formatting and TypeScript passed. Backend type check and frontend test, lint and
  format gates are absent. Launch and live browser checks reserved for W2.
- 2026-12-17: Handoff for W2. Start at `README.md`, `README.ru.md` and `docs/task.md`.
  Use a disposable project copy for the two-terminal setup and reset. The reset replaces
  the catalog and records, so reopen the dashboard root to clear stale IDs. Enter
  `1500` for amounts, follow the browser locale for date fields and check both languages.
  No outstanding decisions.
- 2026-12-17: W2 done. Followed the common commands in both guides on Windows from
  `D:\Temp\phase-1-90aa16d7\handover-first-run`, a clean copy without a database,
  virtual environment or node_modules. Migrations, plain seed, runserver on 8000, npm ci,
  Vite on 5173 and the documented tests all worked. macOS and Linux were not run.
- 2026-12-17: Checked all eight requirements from `docs/task.md` in Chromium in English
  and Russian. On Overview, 6,900 ₽ revenue less 4,000 ₽ FIFO cost and 1,290 ₽ expenses
  gave 1,610 ₽ profit and a 23.3% margin. Product A and B profits were 850 and 760 ₽.
  Ozon and WB earned 1,410 and 200 ₽. Commission led at 690 ₽, followed by advertising
  at 330 ₽ and logistics at 270 ₽. All three groupings matched the expected figures.
  Remaining stock was one A at 1,000 ₽ and three B at 600 ₽, worth 2,800 ₽ in total.
- 2026-12-17: Checked the three sales, their charges and all three receipts in Transactions.
  Each of 69 figures opened a panel with a matching total at both 375 and 1,280 px per
  language. Filtering to 5 December left one sale, no receipts and 5,000 ₽ in stock
  (two A, five B). Panel and ledger showed 800 ₽ from 1 December and 1,000 ₽ from
  3 December, giving 3,000 − 1,800 − 550 = 650 ₽ profit. Enter, Escape, Back, reload
  and language persistence worked.
- 2026-12-17: Both languages showed field errors on each form for missing date, zero
  quantity and `1,500`. A long new name returned 400. Catalog and estimate failures
  recovered on retry. Selling two A on Ozon on 8 or 2 December returned 409 with one
  available. On 4 December the warning named the existing 6 December WB sale with zero
  available. All three rejections preserved the draft and every database row.
- 2026-12-17: From the sample in each language, one A at 1,500 ₽ on Ozon on 8 December
  with estimates of 150, 50 and 75 ₽ gave 1,835 ₽ profit and 1,800 ₽ stock. Receiving one A
  at 500 ₽ on 2 December gave 3,500 ₽ COGS, 2,110 ₽ profit and 3,800 ₽ stock. Double
  clicking Save produced one POST per example. Overview and a second tab's open profit
  panel refreshed without reload. A new product receipt and sale appeared in Transactions
  with exact kopecks, marketplace estimates and an edited commission.
- 2026-12-17: Plain seed preserved saved examples. Reset only the disposable database
  between examples and after the walk. Reopened the root and verified the sample again,
  including all four allocations. The workspace database matched and its SHA-256 stayed
  unchanged. Stopped both servers and checked that both ports were free.
- 2026-12-17: All six gates passed in the workspace. Django ran 21 tests, Ruff lint and
  formatting passed (19 files), migrations had no drift, and TypeScript and the Vite
  build passed. No backend type check or frontend test, lint or format gates exist.
- 2026-12-17: Harness. uv fell back to copying dependencies when hard links were unavailable.
- 2026-12-17: Harness. The built-in browser host was unavailable. Used the installed Playwright Chromium against the running servers.
- 2026-12-17: Harness. The two-tab check required an explicit browser context. Reran successfully.
- 2026-12-17: Handoff for close-out. Inspect `README.md`, `README.ru.md` and this log
  against `unit-04-handover-pre` and the no-HEAD diff. Reuse the temporary project and
  `handover-intro.py`, `handover-edits.py` and `handover-restored.py` beside it for
  live checks. No outstanding decisions, new assumptions or shared-file claims.
- 2026-12-17: Close-out done. Reviewed the no-HEAD diff and `unit-04-handover-pre`.
  The four reviews of reuse, clarity, efficiency and placement found no issues.
  Independent high-depth correctness and plan reviews passed all seven acceptance
  checks. No fixes, skipped findings, changed assertions or blocked items.
- 2026-12-17: Reran all six gates. All 21 Django tests passed, Ruff found no lint
  or formatting issues in 19 files, migrations had no drift, and TypeScript and the
  Vite production build passed. Backend type check and frontend test, lint and format
  gates are absent.
- 2026-12-17: Verified the two guides and 45 application files matched the W2 copy.
  Reran the five examples, form errors, new product, double-click and two-tab checks
  in both languages on Windows with Playwright Chromium. Rejected sales preserved
  rows and drafts. Sale and receipt examples gave 1,835 and 2,110 ₽ profit respectively.
  After reset, checked all 69 panels per language (English at 375 px, Russian at
  1,280 px), both ledgers and keyboard navigation. Profit and stock matched 1,610
  and 2,800 ₽ overall and 650 and 5,000 ₽ on 5 December. Workspace SHA-256 unchanged,
  all four allocations intact and both servers stopped. macOS and Linux were not run.
- 2026-12-17: Handoff for phase close-out. Start with `README.md`, `README.ru.md`
  and this log. Release the handover claim. The sample assumes 2026 as planned.
  No new decisions, follow-ups or tooling issues.
