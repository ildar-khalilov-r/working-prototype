# Marketplace analytics prototype

A small management dashboard for a business owner who sells on Ozon and Wildberries: FIFO cost,
profit, expenses and stock value, with every figure traceable to its transactions. The assignment is
`docs/task.md`. Terms and FIFO rules follow the Task #1 design in `../inventory-design/en/README.md`.

## Layout

| Folder | Holds |
|---|---|
| `backend/` | Django + Django REST Framework, SQLite. One project (`config`), one app (`analytics`) |
| `frontend/` | React + TypeScript, built with Vite |
| `plans/` | Phase plans and their progress |
| `docs/` | The assignment |

Python is managed with `uv`, JavaScript with `npm`.

## The contract

- The API is defined once, in the DRF serializers. `npm --prefix frontend run types` generates the
  TypeScript types from the OpenAPI schema into `frontend/src/api/schema.d.ts`. Never edit that file
  or write a response type by hand.
- Order of work when the API changes: serializer → view → regenerate types → frontend.
- Money is an integer number of kopecks in the database, the SQL and the API (`_kop` suffix). Only
  the frontend's money module converts to and from roubles. Dates are ISO `YYYY-MM-DD`.
- The backend makes every business decision (cost, profit, stock, rejection). The frontend formats
  and displays.

## Code rules

- **Derive, don't store.** FIFO allocations are the only derived data stored, because FIFO can't be
  expressed as a simple aggregate. Cost, profit, margin and stock are computed when read.
- **One write path.** Receipts and sales are created only through `analytics/services.py`, which
  rebuilds the product's FIFO allocations in the same database transaction.
- **SQL takes parameters.** Never build a query by joining strings with user input.
- **Environment variables** are read only in `backend/config/settings.py`.
- **Comments** only for a non-obvious reason, tagged `NOTE:`, `HACK:` or `IMPORTANT:` and stating what
  is true now. No narration, no history.
- **Visible text** lives only in the frontend dictionaries, in English and Russian. The API sends codes,
  not wording.
- **Every screen that loads data** handles loading, empty and error states through the shared
  component, never a hand-written branch beside it.
- **Dependencies:** only those the current phase plan lists. Anything else is a question to the user.

## Gates

These commands exist once the first feature of phase 1 (`earnings`) is done. Run them from the
repo root.

| | Test | Lint | Type check | Format | Build |
|---|---|---|---|---|---|
| Backend | `uv run --directory backend python manage.py test` | `uv run --directory backend ruff check .` | | `uv run --directory backend ruff format --check .` | `uv run --directory backend python manage.py makemigrations --check --dry-run` |
| Frontend | | | `npm --prefix frontend run typecheck` | | `npm --prefix frontend run build` |

An empty cell is a gate that doesn't exist. Say so; don't invent a command for it.

## Git

- Commit or push only when the user asks.
- Never run a command that destroys uncommitted work (`checkout -- .`, `restore`, `reset --hard`,
  `clean`, `stash drop`, `branch -D`).
- Until the first commit there is no `HEAD`, so `git diff HEAD` fails and new files are invisible to
  `git diff`. Run `git add -N <file>` for each new file, then use `git diff -- <paths>` naming the
  files under review. `-N` records only that the file exists; it stages no content.

## Phase plans

A phase lives in `plans/phase-<N>/`. Its umbrella `plan.md` and `progress.md` cover the whole phase,
and each feature is a sub-phase with its own folder and the same two files. A feature is a vertical
slice through database, API and interface that ends in a working app; phases are never split by layer.
Features run one at a time, and the files pass from each finished feature to the next.

- **`plan.md`** records decisions, never progress. Umbrella: goal, terms, decisions with rejected
  alternatives, contract, dependencies, pre-mortem, order. Feature: outcome, owned files and the work items.
- **`progress.md`** records state. Umbrella: the board of sub-phases with `Depends on`, shared-file
  claims, the open-questions index and a Log. Feature: a status board (`Item`, `Kind`, `Status`,
  `Owner`), acceptance checklists and a Log.
- **`Kind`** is `risky`, `standard` or `mechanical`. **`Status`** is `todo`, `in_progress`, `done` or
  `blocked`.
- **`questions.md`** exists only when an unattended run had to assume something. Each entry has an ID
  (`Q1-records-1`), the context, the options, what was assumed and why it was the most reversible
  reading, what is in the tree because of it, and what reversing it costs.
- Follow-ups are `F<phase>-<feature>-<n>`, each with its file and cost.
