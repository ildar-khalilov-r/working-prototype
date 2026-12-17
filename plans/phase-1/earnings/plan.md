# Phase 1, earnings: how much did we earn?

Decisions, contract, screen structure, languages and expected figures: [../plan.md](../plan.md).

**Outcome:** the owner opens the app and sees profit, revenue, COGS, expenses, margin and stock value
for the test data, in English or Russian.

**Owns:** `backend/`, `frontend/`, `README.md`, `.gitignore` until it is done; then they pass to
`tracing`.

## W1. Backend project, models and test data

- Run `git init` if the folder isn't a repository yet. `.gitignore` covers the SQLite file, virtual
  environments, `node_modules` and build output.
- `backend/config/` is the project and `backend/analytics/` the app. No login: DRF authentication
  classes are empty and the server listens on localhost only. Keep Django's `auth` and `contenttypes`
  apps installed, because DRF's defaults expect them.
- Models: `Product`, `Marketplace`, `Receipt`, `Sale`, `FifoAllocation` (sale, receipt, quantity).
  The allocation stores no cost, because the receipt already has it. Database constraints require
  positive quantities and non-negative money.
- `backend/analytics/seed.json` holds the tables from `docs/task.md`. The `seed` command loads it
  into an empty database and does nothing if data exists; `seed --reset` clears everything first.

## W2. FIFO and the headline report

- `analytics/fifo.py`: a pure function from a product's receipts and sales to allocations, or to the
  first sale that can't be covered with the units available to it. No database access.
- `analytics/services.py`: rebuilds one product's allocations in a transaction. `seed` uses it.
- `analytics/reports.py`: parameterised SQL through `connection.cursor()`. One per-sale query
  (revenue, COGS, each expense, profit) is the base for every total, so later breakdowns can't
  disagree with it. A second query gives units left per receipt.
- `GET report/` returns totals and stock value, with typed response serializers.

**Reserved for `tracing`:** the period and breakdowns. **For `records`:** creating rows.

## W3. App shell and headline figures

- Vite project, `/api` proxy, generated types, API client, money and date formatting, dictionaries and
  language switch, and the shared loading, empty and error component.
- Overview sections 1 and 2.
- A short `README.md`: the commands to set up, load the test data and launch, so the app can be opened
  from this point on.

## W4. Verification

Run every gate in `AGENTS.md` § Gates. Then follow the README from its first command on fresh test
data and check the screen in both languages.
