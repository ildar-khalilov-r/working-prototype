# Phase 1, tracing: where does it come from?

Decisions, contract, screen structure, languages and expected figures: [../plan.md](../plan.md).

**Outcome:** the owner picks a period, sees which products and marketplaces make the profit and where
expenses are highest, and opens any figure to see the transactions behind it.

**Owns:** `backend/`, `frontend/` once `earnings` is done; then they pass to `records`.

## W1. Period, breakdowns and transactions API

- `report/` accepts the period and adds breakdowns by product, by marketplace and by both, plus stock
  as of the period end with its remaining layers. They group the existing per-sale query.
- `sales/` with the layers each sale consumed, and `receipts/` with units left as of the period end.
- `analytics/errors.py`: the exception handler that gives every `400` its one shape (D19).

## W2. Period filter and breakdowns

- Period filter: All data (default), This month, Last 7 days, and a custom range. The view and period
  are kept in the URL.
- Overview sections 3 to 5.

## W3. Breakdown panel and Transactions view

- Every figure opens the panel. The Transactions view lists sales and receipts for the period.
- Amounts come from the API. The panel doesn't recalculate profit or cost.

## W4. Verification

Run every gate in `AGENTS.md` § Gates, then walk both views with a full, a partial and an empty period,
in both languages and at phone width.
