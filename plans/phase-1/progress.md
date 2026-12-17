# Phase 1: progress

## Board

| Sub-phase | Depends on | Items | Status | Owner |
|---|---|---|---|---|
| [earnings](earnings/plan.md) | — | W1–W4 | done | earnings |
| [tracing](tracing/plan.md) | earnings | W1–W4 | done | tracing |
| [records](records/plan.md) | tracing | W1–W3 | done | records |
| [handover](handover/plan.md) | records | W1–W2 | done | handover |

## Shared-file claims

| File | Owner | Claimed by | For |
|---|---|---|---|
| | | | |

## Open questions

| ID | Sub-phase | Question | Status |
|---|---|---|---|
| | | | |

The one unconfirmed planning assumption is that dates are in 2026.

## Log

- 2026-12-17: plan written. Nothing has started.
- 2026-12-17: the user settled the planning assumptions (D6–D9). Two languages added the error-code
  contract (D19) and the dictionaries (D20).
- 2026-12-17: regrouped from backend and frontend into four features, at the user's request.
- 2026-12-17: started earnings. File-copy baseline `D:\Temp\phase-1-90aa16d7\unit-01-earnings-pre`. No Git repository in the workspace.
- 2026-12-17: Loaded the public [dataviz skill](https://github.com/mikeandrusyak/dataviz-skill/blob/main/SKILL.md) as chart design guidance. Use direct labels, proportional bars, zero baselines, and distinguish losses by position and sign.
- 2026-12-17: earnings complete. Six gates passed with seven tests. Independent plan and correctness reviews passed. Fresh setup, bilingual browser totals, retry, empty and stale requests verified.
- 2026-12-17: Started tracing. Snapshot `D:\Temp\phase-1-90aa16d7\unit-02-tracing-pre`.
- 2026-12-17: tracing complete. Six gates passed with 12 tests. Both reviews passed after calendar and URL fixes. All 69 figures opened matching panels in each language, including earlier FIFO layers on 5 December. Reject malformed scopes and avoid date normalization.
- 2026-12-17: Started records. Snapshot `D:\Temp\phase-1-90aa16d7\unit-03-records-pre`.
- 2026-12-17: records complete. Six gates passed with 21 tests and clean regenerated types. Both reviews passed after estimate retry and error-code fixes. Verified all five changes in both languages and one POST per double click. For uncertain network loss check the refreshed ledger before retrying.
- 2026-12-17: Third-area checks passed. Django ran 21 tests, Ruff lint and formatting passed (19 files), migrations had no drift, and TypeScript and the production build passed. Zero open questions. Backend type checking and frontend tests, lint and formatting have no gates.
- 2026-12-17: Pre-mortem check. Keep one row per sale before summing costs (three sales from four allocations). Keep IMMEDIATE plus atomic full-product rebuilds (losing concurrent sale returns 409 and no partial data). Keep save locks and request identity guards after Back or a retry. Estimates must preserve manual edits.
- 2026-12-17: Reopened records close-out for [F1-records-1](reviews.md). A second tab may load fresh sales beside a stale total. Verify and repair the post-save refresh path.
- 2026-12-17: records complete. F1-records-1 verified in two tabs. Confirmed and uncertain writes notify same-origin tabs supporting BroadcastChannel. Rejections do not refresh. Six checks and a focused review passed.
- 2026-12-17: Started handover. Snapshot `D:\Temp\phase-1-90aa16d7\unit-04-handover-pre`.
- 2026-12-17: handover complete. All seven acceptance criteria and six gates passed. On Windows, the isolated install and Chromium walkthrough verified both guides, both languages, all 69 controls per language and all five changes. The seed was restored in the copy and the workspace database stayed unchanged.
- 2026-12-17: Reopened records close-out for [F1-records-2](reviews.md). Refresh estimates and catalog after another tab saves without losing manual edits.
- 2026-12-17: records complete. F1-records-2 passed peer refresh, manual edit preservation, delayed response and retry checks. The independent lifecycle review passed. Both languages passed all five change scenarios again. No change to the API or guide commands.
- 2026-12-17: Final integrated checks passed after both [review findings](reviews.md) were closed. All 21 Django tests, Ruff lint and formatting, migration drift, TypeScript and the production build passed. There are zero open questions and no outstanding claims.
- 2026-12-17: The original risks remain covered by grouped FIFO costs, atomic SQLite writes and guarded saves. Keep open forms and panels synchronized on peer writes. Refresh estimates without replacing manual edits. No commits or pushes.
