# Phase 1: working prototype

## Goal

A business owner opens the dashboard in the morning and within a few minutes sees how much they
earned, which products make the profit, where expenses are highest, how much money sits in stock, and
which transactions make up any of those figures. They can add a receipt or a sale and see every
figure update. Requirements: `docs/task.md`.

## Terms

| Term | Meaning |
|---|---|
| Receipt, cost layer | One purchase of one product at one price per unit. FIFO consumes the oldest layer first |
| Allocation | How many units of a sale came from which receipt |
| COGS | Cost of the units a sale consumed. Shown separately from expenses |
| Expenses | Commission + logistics + advertising, belonging to one sale |
| Profit | Revenue − COGS − expenses |
| Margin | Profit ÷ revenue. Undefined (`null`, shown as "—") when revenue is 0 |
| Period | Inclusive date range applied to sales. Either end may be open |
| Stock as of | Units and value left at the close of a day |

## Decisions

Confirmed by the user (2026-12-17):

| # | Decision | Rejected, and why |
|---|---|---|
| D1 | "Purchase Price" is per unit | Total for the line: Product B would cost 120 ₽ and sell for 1,200 ₽, and unit costs would need rounding |
| D2 | Stock is shown as of the period's end; with no end date, as of the last transaction | Always current: wouldn't match the other figures for a past period |
| D3 | A sale that stock can't cover is rejected | Save and flag as a shortage (the Task #1 rule): adds an "incomplete" state to every figure |
| D4 | Expenses on a new sale are prefilled from earlier sales and can be edited | Default 0: a forgotten field overstates profit. Always calculated: real charges couldn't be recorded |
| D5 | React frontend, Django REST Framework backend | Node API; server-rendered pages |
| D6 | The task's 35 minutes apply: no editing or deleting records, CSV export, dark theme or browser tests | A fuller build: beyond the assignment |
| D7 | Interface and README in English and Russian, with a switch in the header | One language: English suits the reviewers, Russian the business owner |
| D8 | A receipt may name a new product; a sale may only use an existing one | Fixed product list: testing would be limited to two products |
| D9 | If a product has no earlier sale on the chosen marketplace, the estimate uses that marketplace's sales of all products, and the form says so. With none at all, the fields start at 0 | Empty fields: slower entry. Always 0: overstates profit |

Follow from those, or chosen while planning:

| # | Decision | Rejected, and why |
|---|---|---|
| D10 | FIFO is one queue per product, shared by both marketplaces. Order: date, then receipts before sales, then id | A queue per marketplace: stock isn't split by marketplace in the data |
| D11 | FIFO always runs over the product's full history. The period only selects which sales are summed | FIFO within the period: a sale's cost would change with the filter |
| D12 | Saving a receipt or sale rebuilds that product's allocations in the same transaction. If any sale ends up uncovered, everything rolls back | Checking only current stock: a back-dated sale could take units a later sale already used |
| D13 | FIFO is a pure Python function; reports are SQL over its stored allocations | FIFO in SQL window functions: hard to read and to test. Reports in Python: the task requires SQL |
| D14 | Money is stored as integer kopecks | `DecimalField`: Django keeps it as floating point in SQLite, so SQL sums can drift |
| D15 | Expenses are three columns on the sale | A row per expense: more flexible, but the task has exactly three types, one set per sale |
| D16 | `seed --reset` restores the test data | A reset button: one wrong click would erase the user's records |
| D17 | Charts are HTML and CSS bars | A chart library: too much weight for a few bars |
| D18 | Vite proxies `/api` to Django, so both run as dev servers | Django serving the built frontend: extra setup for no benefit in a prototype |
| D19 | The API returns error codes with their values; the frontend holds all wording | Django's translations: text would live in two places and need compiled message files |
| D20 | Two typed dictionaries in the frontend, where a missing key fails the type check | An i18n library: too much for two languages |

Assumption, not confirmed: dates without a year are 2026.

## Contract

Defined in the DRF serializers (`AGENTS.md` § The contract). All endpoints sit under `/api/`.

| Endpoint | Purpose |
|---|---|
| `GET catalog/` | Products and marketplaces, for forms and filters |
| `GET report/?from&to` | Totals; breakdowns by product, by marketplace and by both; stock as of the period end with its layers |
| `GET sales/?from&to&product_id&marketplace_id` | Each sale with revenue, COGS, expenses, profit and the layers it consumed |
| `GET receipts/?from&to&product_id` | Each receipt with units left as of `to` |
| `GET expense-estimate/?product_id&marketplace_id&quantity&unit_price_kop` | Suggested commission, logistics and advertising, and what they are based on |
| `POST receipts/`, `POST sales/` | Create. `201`, or `400` with error codes per field |

`POST sales/` answers `409` when stock can't cover it: `code: "insufficient_stock"`, `available`, the
date and marketplace of the sale that would run short, and whether that is the new sale or an
existing one. An invalid period (`from` after `to`, malformed date) is a `400`.

Every `400` has one shape, set by one DRF exception handler: field → list of `{code, message}`. The
English `message` is for developers; the interface translates `code` and never shows `message`.

**Estimate rule (D4):** commission is total commission ÷ total revenue × the new revenue. Logistics
and advertising are total ÷ total units × the new quantity. Round half up to a kopeck.

## Screen structure

One page with two views, **Overview** and **Transactions**, under a shared header holding the period
filter, the language switch and the "Add receipt" and "Add sale" buttons. The header always states the period and the date
stock is shown for.

**Overview**, top to bottom, in the order the owner's questions come:
1. **How much did we earn?** Profit as the largest figure, then revenue, COGS, expenses, margin and
   money in stock.
2. **Where did the money go?** Revenue stepping down through COGS, commission, logistics and
   advertising to profit.
3. **Which products make the profit?** Profit by product and by marketplace, plus a product by
   marketplace table.
4. **Where are expenses highest?** Expenses ranked by type, and by product and marketplace.
5. **What is tied up in stock?** Units and value per product, expanding to the remaining layers.

**Breakdown panel:** selecting any figure opens a side panel listing the transactions behind it, with
a total equal to that figure. Each sale expands to its calculation, for example
"1 × 800 ₽ (receipt 01.12) + 1 × 1,000 ₽ (receipt 03.12) = 1,800 ₽". The stock figure lists remaining
layers instead.

**Transactions:** sales and receipts tables for the selected period.

The view, period and open panel are kept in the URL, so Back, reload and shared links work.

Load the `dataviz` skill before writing any chart.

## Languages

- `src/i18n/en.ts` defines the keys and `ru.ts` must match its type (D20). No visible text is written
  in a component, including labels for screen readers and the page title.
- The first visit follows the browser's language: Russian if it is Russian, otherwise English. The
  switch is remembered in the browser.
- Numbers, dates and plurals use `Intl`: "1,000 ₽" and "5 Dec 2026" in English, "1 000 ₽" and
  "05.12.2026" in Russian, with the three Russian plural forms.
- API error codes map to dictionary entries; an unknown code gets a general message. Product and
  marketplace names are data and stay as stored.

## Expected figures

Everything below was worked out by hand from `docs/task.md` and is the main acceptance check (₽).

| Scope | Revenue | COGS | Expenses | Profit | Margin |
|---|---:|---:|---:|---:|---:|
| **Total** | 6,900 | 4,000 | 1,290 | **1,610** | 23.3% |
| Product A | 4,500 | 2,800 | 850 | 850 | 18.9% |
| Product B | 2,400 | 1,200 | 440 | 760 | 31.7% |
| Ozon | 5,400 | 3,000 | 990 | 1,410 | 26.1% |
| WB | 1,500 | 1,000 | 300 | 200 | 13.3% |
| Ozon, Product A (05.12) | 3,000 | 1,800 | 550 | 650 | 21.7% |

- Expenses by type: commission 690, logistics 270, advertising 330.
- The 05.12 sale consumed 1 × 800 (01.12) and 1 × 1,000 (03.12).
- Stock: Product A 1 unit = 1,000; Product B 3 units = 1,800; total **2,800**.
- Period 05.12–05.12: revenue 3,000, profit 650, stock as of 05.12 is A 2 = 2,000 and B 5 = 3,000,
  total **5,000**.

Changes, each starting from the test data:

| Action | Result |
|---|---|
| Add receipt 02.12, Product A, 1 × 500 | COGS 3,500, profit 2,110, stock 3,800 |
| Add sale 08.12, Product A, 2 units | Rejected: 1 available |
| Add sale 02.12, Product A, 2 units | Rejected: 1 available on that date |
| Add sale 04.12, Product A, 2 units | Rejected: the existing 06.12 WB sale would run short |
| Estimate: Ozon, Product A, 1 × 1,500 | Commission 150, logistics 50, advertising 75 |

## Dependencies

Approved with this plan; anything else needs the user.

- Backend: `django` (5.2 LTS), `djangorestframework`, `drf-spectacular`; dev: `ruff`.
- Frontend: `react`, `react-dom`; dev: `vite`, `@vitejs/plugin-react`, `typescript`, `@types/react`,
  `@types/react-dom`, `openapi-typescript`.

## Pre-mortem

| Likelihood | Failure | Constraint |
|---|---|---|
| Likely | Sales totals multiply when a sale that consumed two layers is joined to its allocations | Sum allocations per sale before joining. Seed sale 05.12 consumes two layers, so the expected figures catch it |
| Plausible | A rejected sale leaves its row or half-rebuilt allocations behind | Insert and rebuild in one `transaction.atomic`, with SQLite `transaction_mode: IMMEDIATE`. Test that a rejection changes no rows |
| Plausible | A double click saves the same sale twice, or a slow response overwrites newer figures | Disable the form while saving; ignore responses for a period that is no longer selected |

## Order

Four features, each crossing the database, API and interface and ending in an app that can be opened:
`earnings` → `tracing` → `records` → `handover`. They run one after another because they edit the same
files.

Building the whole backend first was rejected (the user, 2026-12-17): nothing could be shown if time
ran out halfway, and problems between the API and the interface would surface late. If time does run
out, stop after a finished feature. After `tracing`, only adding records is missing from the required
features.
