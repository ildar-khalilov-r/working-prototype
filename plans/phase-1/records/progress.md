# Phase 1, records: progress

| Item | Kind | Status | Owner |
|---|---|---|---|
| W1 Saving API | risky | done | records_api |
| W2 Forms | risky | done | records_ui |
| W3 Verification | standard | done | records_verify |

## Acceptance

"Expected figures" means the section of that name in [../plan.md](../plan.md).

### W1
- [x] Test: the three rejected sales in Expected figures are refused, and the row counts of sales and
      allocations are unchanged afterwards
- [x] Test: receipt 02.12, Product A, 1 × 500 ₽ gives profit 2,110 ₽ and stock 3,800 ₽
- [x] Zero or negative quantity, negative money and an unknown product return `400` with the field and
      an error code
- [x] A rejected sale returns `409` with its code, the available units and the sale that would run short
- [x] The Ozon, Product A estimate equals Expected figures. WB, Product B falls back to WB's other
      sales and says so

### W2
- [x] Adding receipt 02.12, Product A, 1 × 500 ₽ changes profit to 2,110 ₽ and stock to 3,800 ₽ without
      a reload
- [x] The three rejected sales each show why, in both languages, and keep the form's input
- [x] Ozon, Product A, 1 × 1,500 ₽ suggests 150, 50 and 75 ₽; an edited field keeps its value when the
      quantity changes
- [x] Amounts with kopecks are accepted with a comma or a point, and saved exactly; "1,500" is refused
      with an explanation
- [x] A double click on Save creates one record
- [x] A failed save can be retried without retyping
- [x] A receipt with a new product makes that product available in the sale form

### W3
- [x] Every gate passes
- [x] The walk in the plan was done, with results in the Log
- [x] The database is back to the test data

## Log

- 2026-12-17: plan written. Nothing has started.
- 2026-12-17: W1 done. Checked the no-HEAD intent-to-add diff against
  `D:\Temp\phase-1-90aa16d7\unit-03-records-pre`. Preserved GET filters, SQL per-sale
  aggregation, the service write path and SQLite IMMEDIATE. Independent high-depth review
  found numeric product names were coerced to strings. Rejected them with a field code and
  added a ledger-preserving test. No new assumptions or claims.
- 2026-12-17: Seeded Django API tests confirmed HTTP 409 for two Product A units on 2 and
  8 Dec (1 available), and on 4 Dec (existing WB sale on 6 Dec, 0 available). All rows stayed
  identical after each. A failed rebuild rolled back a new product and receipt. A 2 Dec
  receipt for 500 ₽ gave 3,500 ₽ COGS, 2,110 ₽ profit and 3,800 ₽ stock. Ozon A gave
  150/50/75 ₽, WB B used WB history for 150/50/100 ₽. No history gave zeros. Checked
  half-kopeck rounding, zero historical revenue, edited expenses, dates, IDs and amount limits.
- 2026-12-17: Two concurrent Django clients attempted to buy the last unit on a fresh
  temporary file-backed SQLite database. One returned 201, the other 409 with 0 available.
  Final counts were four sales and five allocations. Malformed JSON returned coded 400,
  form posts 415. Sample database SHA-256 unchanged. Browser walk reserved for W3.
- 2026-12-17: 20 Django tests, Ruff lint and format, validated OpenAPI generation and
  TypeScript passed. Backend type check and frontend test, lint and format absent.
  Builds reserved for W3.
- 2026-12-17: Harness issue resolved. Concurrent Ruff commands warned of cache write
  access denied. Both commands passed without warnings when rerun separately.
- 2026-12-17: Handoff for W2. See `frontend/src/api/schema.d.ts`, `api/client.ts`,
  `money.ts` and `backend/analytics/serializers.py`. POST JSON using ReceiptCreate
  (exactly one product_id or product_name, trimmed exact name reuses a product)
  or SaleCreate. Use Created, StockConflict, the generated field errors and Catalog.
  ExpenseEstimate.basis is product, marketplace or none. Zero historical revenue gives
  zero commission. Refresh all active data on save. Format kopecks exactly even for
  8900000000000001, where division by 100 displays .02 instead of .01. Verify both
  display and editable values. No open decisions.
- 2026-12-17: W2 done. Checked the intent-to-add diff and the records snapshot. No new
  assumptions or shared-file claims. Twenty Django tests, Ruff lint and format, and
  TypeScript passed. Backend type check and frontend test, lint and format gates absent.
  Builds reserved for W3. Exact display and edit checks covered 8900000000000001 kopecks,
  MAX_SAFE_INTEGER and negative fractions in both languages.
- 2026-12-17: Chromium smoke run against a separate seeded SQLite file. Ozon A suggested
  150/50/75 ₽ and preserved an edited commission on quantity change. Both English and
  Russian retained the draft and explained 1 available on 2 and 8 Dec, and 0 available for
  the existing 6 Dec WB sale after a 4 Dec attempt. A 503 followed by a double-click retry
  created one 2 Dec receipt for 500 ₽ and showed 2,110 ₽ profit and 3,800 ₽ stock in place.
  An in-flight sale double click with Escape and Back issued one POST.
- 2026-12-17: A new product became selectable after an inline 400 name error was corrected.
  A receipt at “1 010,01” and sale at “1400.05” saved 101001 and 140005 kopecks, with the
  marketplace fallback and manual charges. “1,500” was refused. Both ledgers refreshed.
  Verified the outside-period notice with unchanged dates, empty catalog, catalog and
  estimate retries, focus return on Escape, and delayed estimates across edits and re-entry.
  Fixed Back by keeping the close listener attached during the navigation render.
- 2026-12-17: Independent medium review identified two failure cases. Verified both fixes
  in Chromium. A truncated 201 body still closes the dialog and refreshes the ledger.
  A dropped connection after commit refreshes the active data and keeps the draft with a
  warning to check transactions before retrying. The API has no idempotency key. A failed
  estimate permits a valid sale with all three charges entered manually.
- 2026-12-17: Harness issue resolved. Strict Mode consumed a one-shot catalog fault before
  retry. Held the fault until the visible error, then released it.
- 2026-12-17: Harness issue resolved. The delayed sale check expected a seeded commission
  after a custom charge had changed history. Corrected the expected amount to 59.54 ₽.
- 2026-12-17: Handoff for W3. Run all gates and repeat each Changes row from fresh seed.
  See `frontend/src/RecordDialog.tsx` for field names and `api/client.ts` for requests.
  Add sale and Add receipt are in the header. Sample DB SHA-256 unchanged, smoke servers
  stopped. No outstanding decisions.
- 2026-12-17: W3 done. All six gates passed, including 20 Django tests, Ruff lint and
  format, a clean migration check, TypeScript and the Vite build. Backend type check and
  frontend test, lint and format gates are absent. Reviewed the no-HEAD intent-to-add diff.
- 2026-12-17: Ran all five Changes rows through Chromium in English at 1280 px and Russian
  at 390 px. Reset a separate SQLite database before each of the ten cases. Each began
  with 1,610 ₽ profit, 2,800 ₽ stock and the four original FIFO allocations.
  - The 2 Dec Product A receipt at 500 ₽ updated COGS to 3,500 ₽, profit to 2,110 ₽ and
    stock to 3,800 ₽. The 5 Dec sale showed 800 + 500 = 1,300 ₽ from 1 and 2 Dec.
  - Ozon A sales of two units on 8 and 2 Dec each showed one available. The 4 Dec attempt
    named the existing 6 Dec WB sale with zero available. Each 409 kept every form value
    and left all catalog, receipt, sale and allocation rows identical.
  - Ozon A at 1 × 1,500 ₽ suggested 150/50/75 ₽. An edited commission survived a quantity
    change. Restored the suggestion and saved one unit on 8 Dec. Profit became 1,835 ₽,
    stock 1,800 ₽ and the sale consumed the last 1,000 ₽ unit from 3 Dec.
  - Both successful actions used a double click. Each issued one POST, created one row and
    refreshed the overview without a reload. Checked the stock panel, ledgers and FIFO
    calculations against the database. No browser errors.
- 2026-12-17: Reset the disposable database again. Both it and the workspace database
  matched the seed catalog, receipts, sales and original FIFO layers. The workspace
  SHA-256 stayed unchanged. Both servers stopped. No new assumptions or claims.
- 2026-12-17: Handoff for close-out. Start with `backend/analytics/services.py`,
  `frontend/src/RecordDialog.tsx` and `frontend/src/api/client.ts`. W3 used
  `D:\Temp\phase-1-90aa16d7\w3-check.py` with `w2-server.py`. No open decisions.
- 2026-12-17: Records close-out done. Compared the no-HEAD intent-to-add diff with
  `D:\Temp\phase-1-90aa16d7\unit-03-records-pre`. Four independent cleanup reviews
  covered reuse, simplicity, efficiency and placement. Combined the sales aggregates
  for write validation, shared the quantity limit, and used SQL defaults for empty
  totals. Reused the date helper, expense labels and catalog options. Whole roubles
  skip fractional formatting. Verified exact editable and displayed amounts through
  MAX_SAFE_INTEGER in both languages, including negative display and fractional values.
  Added a boundary test for total revenue and costs, including full ledger equality
  one kopeck over the limit. No assertions weakened. Regenerated types were identical.
- 2026-12-17: Independent high-depth correctness and plan reviews passed on recheck.
  All 15 acceptance criteria have evidence. Reproduced stale validation in Chromium
  after a failed estimate, Save and Retry. Retrying now clears the untouched expense
  errors and preserves an invalid manual commission. Injected unknown 400 field codes
  and a 409 conflict code to verify the generic localized message. Both fixes passed
  in `close-retry.py` alongside the W3 harness.
- 2026-12-17: All six gates passed. Django ran 21 tests. Ruff lint and formatting,
  migration drift, TypeScript and Vite passed. No backend type check or frontend
  test, lint or format gates. No new harness issues, assumptions or shared claims.
- 2026-12-17: Ran the W2 and W3 Chromium checks again on disposable databases.
  All five Changes cases passed from fresh seeds in English and Russian. The receipt
  gave 3,500 ₽ COGS, 2,110 ₽ profit and 3,800 ₽ stock with a 1,300 ₽ FIFO calculation.
  The 8 and 2 Dec attempts showed one available. The 4 Dec attempt showed zero for
  the 6 Dec WB sale. All drafts and rows stayed intact. The estimate gave 150/50/75 ₽,
  kept manual edits and produced 1,835 ₽ profit and 1,800 ₽ stock after a one-unit
  sale. Each double click issued one POST. Verified retry, exact decimal inputs,
  new products, period notices, stale responses and the warning after a lost response.
  The final walk reset its database. The workspace seed hash stayed unchanged and
  all test servers stopped.
- 2026-12-17: Handoff for handover. See `backend/analytics/services.py`,
  `frontend/src/RecordDialog.tsx`, `frontend/src/api/client.ts` and the W3 walk above.
  After a lost connection the dashboard refreshes and asks the user to check transactions
  before retrying. The API has no idempotency key. No unresolved decisions.
- 2026-12-17: F1-records-1 done (small, records_close). Reopened close-out for
  `frontend/src/App.tsx` and `frontend/src/api/client.ts`. Reproduced a 1,610 ₽ total
  beside fresh sales of 1,150 + 200 + 760 ₽ in two Chromium tabs sharing one context.
  The saving tab now signals same-origin peers via BroadcastChannel after a confirmed
  or uncertain write. Peers use the stable report retry callback without rebroadcasting.
  The channel closes on cleanup. A focused independent high-depth lifecycle review passed.
- 2026-12-17: `D:\Temp\phase-1-90aa16d7\records-tabs.py` verified 2,110 ₽ and the
  matching contributions in a panel left open and then reopened. A sale preserved the
  other tab's edited commission. Another backdated receipt refreshed filtered transactions
  without changing the selected day. Each save issued one POST and one report request per
  tab. A lost response after commit refreshed both tabs with a warning on the sender.
  Coded 400 and 409 rejections left all rows intact and triggered zero report requests.
  Without BroadcastChannel the saving tab still refreshed.
- 2026-12-17: All six gates passed again, including 21 Django tests, Ruff lint and
  format, migration drift, TypeScript and Vite. Backend type check and frontend test,
  lint and format are absent. W2 and W3 walks passed again, including all five Changes
  cases in each language. Workspace seed hash unchanged. No new harness issues or claims.
- 2026-12-17: Handoff for handover after F1-records-1. See `App.tsx` and
  `api/client.ts`. Automatic cross-tab refresh requires BroadcastChannel and the same
  frontend origin. No new decisions or blockers.
- 2026-12-17: F1-records-2 done (small to medium, records_close). Reopened close-out
  for `frontend/src/App.tsx`, `RecordDialog.tsx`, `api/client.ts` and `DataState.tsx`.
  Reproduced both issues in two Chromium tabs sharing one context. A WB Product B sale
  draft showed marketplace history at 150/50/100 ₽ after another tab saved the first
  WB B sale at 20/5/10 ₽. A new product from another receipt was missing too.
- 2026-12-17: Open catalogs and estimates now use the same refresh event as the report.
  The shared loading and error UI keeps the form mounted with the last catalog. Save
  waits for a successful catalog refresh and any outstanding suggestions needed by the
  draft. A focused independent high-depth lifecycle review passed after a correction.
  Reproduced obsolete errors on untouched expenses after an estimate outage, Save and
  a peer write. They now clear on fresh suggestions while manual validation stays intact.
- 2026-12-17: All seven cases in `D:\Temp\phase-1-90aa16d7\form-tabs.py` passed.
  Verified the product basis and 20/5/10 ₽ at submission, a manual 13.57 ₽ override,
  newly selectable ABC, preserved selection, draft, form identity and focus, including
  an open new-product receipt. Delayed catalog and estimate responses could not replace
  newer results. A failed catalog refresh blocked submission until retry. A lost sale
  response refreshed both open forms with one POST and a warning on the sender.
- 2026-12-17: All six gates passed, including 21 Django tests, Ruff lint and format,
  migration drift, TypeScript and Vite. No backend type check or frontend test, lint or
  format gates. Reran the F1-records-1, estimate retry, W2 and W3 walks successfully,
  including all five Changes cases in both languages. Workspace seed hash unchanged.
  No new harness issues, assumptions or claims.
- 2026-12-17: Handoff for final review after F1-records-2. Start with `api/client.ts`
  and `RecordDialog.tsx`. Only catalog choices survive a refresh. Estimates are fetched
  again and manual edits take precedence. No open decisions or blockers.
