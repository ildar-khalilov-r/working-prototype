# Marketplace analytics

[По-русски](README.ru.md)

Compare profit and expenses by product and marketplace on Ozon and Wildberries (WB).
Select a figure to trace it to individual sales or see how much each receipt adds to stock value.

## Run locally on Windows, macOS or Linux

Install **Python 3.12+** with `venv` and `pip`, plus **Node.js 24** and **npm**.
`uv` is optional. Open two terminals in the project root, the folder containing
`backend` and `frontend`.

### Terminal 1 · Django API

Choose **one** of the following options. The first two use the virtual environment's
Python directly, so you can skip activation.

**Windows · PowerShell or Command Prompt**

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install Django==5.2.20 djangorestframework==3.18.3 drf-spectacular==0.30.0
.\.venv\Scripts\python.exe backend\manage.py migrate
.\.venv\Scripts\python.exe backend\manage.py seed
.\.venv\Scripts\python.exe backend\manage.py runserver 127.0.0.1:8000
```

**macOS or Linux**

```sh
python3 -m venv .venv
.venv/bin/python -m pip install Django==5.2.20 djangorestframework==3.18.3 drf-spectacular==0.30.0
.venv/bin/python backend/manage.py migrate
.venv/bin/python backend/manage.py seed
.venv/bin/python backend/manage.py runserver 127.0.0.1:8000
```

**With uv · all platforms**

```sh
uv run --directory backend python manage.py migrate
uv run --directory backend python manage.py seed
uv run --directory backend python manage.py runserver 127.0.0.1:8000
```

`migrate` automatically creates the SQLite file `backend/db.sqlite3` and its tables on
first run. You don't need a separate database server. `seed` loads the
[sample data](backend/analytics/seed.json) and skips the import if products or
marketplaces already exist. To start the API again after setup, repeat just the
`runserver` command for your option.

### Terminal 2 · React dashboard

```sh
npm --prefix frontend ci
npm --prefix frontend run dev
```

Keep both terminals running. Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/).
Vite forwards API requests to Django on port 8000. Use **EN** or **RU** in the header.
The browser remembers your choice and uses its own regional format for date inputs.
To stop the servers, press Ctrl+C in each terminal.

## Check the sample

The [assignment](docs/task.md) omits the year. The sample assumes **December 2026** and
treats purchase prices as prices per unit.

1. Select **Overview** and **All data**. Revenue of 6,900 ₽ less 4,000 ₽ cost of goods sold
   (COGS) and 1,290 ₽ expenses gives **1,610 ₽ profit** and a **23.3% margin**.
   Product A earned 850 ₽ and Product B earned 760 ₽. Sales on Ozon generated 1,410 ₽ in
   profit and those on WB generated 200 ₽. Commission was the largest expense at 690 ₽.
2. Click the profit amount and expand the 5 December Ozon sale. One unit from 1 December
   (800 ₽) and one from 3 December (1,000 ₽) cost 1,800 ₽ together. Profit on that sale
   is 3,000 − 1,800 − 550 = **650 ₽**.
3. Close the panel and click the amount under **Stock value**. The remaining stock is worth
   **2,800 ₽**. You have one unit of Product A at 1,000 ₽ and three of Product B at 600 ₽ each.
4. Close the panel. In **Custom range**, set both dates to 5 December 2026 and click **Apply**.
   Profit is 650 ₽ and stock is worth 5,000 ₽ at day end. **Transactions** shows one sale
   and no receipts that day. **Calculation** still shows the earlier purchases.

## Try your own entries

Return to **Overview** and **All data**. Use **Add sale** or **Add receipt**, then **Save**.
To add a product, select **New product…** on a receipt. Sales use existing products.
Enter roubles as `1500` or `1 500`. Only spaces separate thousands. Use a point or comma
for up to two decimal places.

Start each example with the original sample. Rejections leave it unchanged. After a successful
save, reset the sample before trying another row.

| Action in December 2026 | Expected result |
|---|---|
| On 8 December or 2 December, sell 2 units of Product A on Ozon at `1500` each | Rejected. Only one unit is available on either date. |
| Try the same sale on 4 December | Rejected. The WB sale on 6 December would run short. |
| On 8 December, sell 1 unit of Product A on Ozon at `1500` | Accept the suggested 150 ₽ commission, 50 ₽ logistics and 75 ₽ advertising. Profit rises to 1,835 ₽ and stock falls to 1,800 ₽. |
| On 2 December, receive 1 unit of Product A at `500` | COGS falls to 3,500 ₽. Profit rises to 2,110 ₽ and stock to 3,800 ₽. |

The form blocks double clicks during a save. **If the connection drops, reload and check
Transactions with All data selected before retrying.** The server may have saved the entry.
The dashboard ignores outdated responses. Other tabs on the same origin refresh via
`BroadcastChannel` where supported. Otherwise reload them manually.

### Restore the sample

**Resetting deletes all local sales, receipts, products and marketplaces, including your
entries.** To replace them with the sample, run the command for your setup in another
terminal at the project root.

| Setup | Reset command |
|---|---|
| Windows with pip | `.\.venv\Scripts\python.exe backend\manage.py seed --reset` |
| macOS or Linux with pip | `.venv/bin/python backend/manage.py seed --reset` |
| With uv | `uv run --directory backend python manage.py seed --reset` |

Reopen [the dashboard](http://127.0.0.1:5173/) to clear the date filter and any open
panel. The reset assigns new IDs, so old panel links may no longer work.

## How the figures work

- **FIFO** uses one queue per product across both marketplaces. [`allocate` in fifo.py](backend/analytics/fifo.py)
  uses the oldest available units first. On the same day receipts precede sales, then IDs
  determine order within each group. [services.py](backend/analytics/services.py) saves the
  entry and rebuilds allocations for the product's full history in one SQLite `IMMEDIATE`
  transaction. A shortage on any sale rolls back the entire change.
- **Reports** use [SQL in reports.py](backend/analytics/reports.py) to sum costs per sale before
  joining them to sales, so a sale spanning two receipts counts revenue and expenses once.
  Money uses integer kopecks. Margin is profit divided by revenue, shown as “—” for zero
  revenue. Both date bounds are inclusive and optional. Stock includes earlier receipts
  and reflects the end date or the last transaction if no end date is set.
- **Expenses** are totals for each sale. [estimates.py](backend/analytics/estimates.py) uses all
  saved sales of the product on the chosen marketplace, regardless of date. With no matches it uses all products
  there, then defaults to zero if the marketplace has no sales. Commission follows the
  historical share of revenue. Logistics and advertising use average charges per unit.
  Estimates round to the nearest kopeck, with ties rounded up. You can edit each total
  before saving. New estimates preserve manual edits.

## Tests and limits

Run the [automated tests](backend/analytics/tests.py) from the project root to check report
totals, FIFO, estimates and rollback.

| Setup | Test command |
|---|---|
| Windows with pip | `.\.venv\Scripts\python.exe backend\manage.py test analytics` |
| macOS or Linux with pip | `.venv/bin/python backend/manage.py test analytics` |
| With uv | `uv run --directory backend python manage.py test` |

This local prototype has no login or live marketplace connection. It excludes taxes, overhead
and returns. It supports adding records only. CSV export, dark mode and automated browser
tests are outside its scope.
