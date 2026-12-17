# Phase 1 integration reviews

## After records, 2026-12-17

Baseline `D:\Temp\phase-1-90aa16d7\unit-01-earnings-pre`. All six combined checks passed, including 21 Django tests.

The independent reviewer traced FIFO, rollback, generated API types, request cancellation and same-tab saves. One issue crossed the records and tracing views.

| ID | Evidence | Action |
|---|---|---|
| F1-records-1 | `frontend/src/App.tsx:17,85–88`, `frontend/src/Transactions.tsx:117,159`. A 2 December receipt of Product A at 500 ₽ in another tab can leave a cached 1,610 ₽ beside fresh sales worth 2,110 ₽. | Small. Verify in two tabs and reuse the report refresh path after a save. |

Closed F1-records-1. Chromium reproduced the mismatch. Same-origin tabs now use `BroadcastChannel` to invalidate reports after confirmed or uncertain writes. Open and reopened panels showed 2,110 ₽ with one request per tab. Coded rejections caused no refresh. Drafts and filters survived. The focused lifecycle review and all six checks passed.

## After handover, 2026-12-17

The final reviewer checked the 48 files across all areas against the same baseline. All six combined checks passed. The review confirmed the report fix and identified a related gap in an open form.

| ID | Evidence | Action |
|---|---|---|
| F1-records-2 | `frontend/src/App.tsx:17–23,90–106`, `frontend/src/RecordDialog.tsx:25,79–90`, `frontend/src/api/client.ts:20–23`. A sale in a second tab can change the estimate basis while the first tab still shows marketplace history. A newly created product is absent from an open catalog. | Small to medium. Refresh open form data on the same event, preserving manual entries. |

Closed F1-records-2. Both cases reproduced. An open Product B sale on WB now switches from the marketplace estimate of 150/50/100 ₽ to the product estimate of 20/5/10 ₽ after a sale in another tab. New products appear without closing the draft. Seven Chromium scenarios covered submitted values, focus, manual edits, delayed requests, errors, retries and a lost response. The lifecycle reviewer confirmed the validation fix. The five seeded changes passed again in both languages.

All six final checks passed after the fixes, with 21 Django tests. Neither milestone has outstanding findings.
