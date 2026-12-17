# Phase 1, records: what if I add a receipt or a sale?

Decisions, contract, screen structure, languages and expected figures: [../plan.md](../plan.md).

**Outcome:** the owner adds a receipt or a sale and every figure updates without a reload. A sale that
stock can't cover is refused with a clear reason.

**Owns:** `backend/`, `frontend/` once `tracing` is done; then they pass to `handover`.

## W1. Saving API

**Goal:** every receipt or sale is saved with correct allocations, or not saved at all (D10–D12).

- `create_receipt` and `create_sale` in `analytics/services.py`, using the existing rebuild.
- `POST receipts/`, `POST sales/` with the `409` stock rejection, `catalog/` for the form lists, and
  `expense-estimate/` with its rule in `analytics/estimates.py`.

## W2. Forms

- Two forms in a dialog. A receipt can name a new product (D8).
- The sale form requests the estimate when product, marketplace, quantity or price changes, says what
  it is based on, and never overwrites an expense field the user has edited.
- Field errors appear beside their fields. A stock rejection explains how many units are available and
  which sale would run short, and keeps the input.
- Amounts accept a comma or a point as the decimal mark, and spaces between thousands. More than two
  decimals is an error, so "1,500" is refused instead of being saved as 1.50 ₽.
- After saving, the dialog closes and all data for the current period reloads. If the new record falls
  outside the period, say so.

## W3. Verification

Run every gate in `AGENTS.md` § Gates, then do each row of the *Changes* table through the forms,
resetting the test data between rows.
