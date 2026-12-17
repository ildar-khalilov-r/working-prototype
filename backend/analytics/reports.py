from datetime import date

from django.db import connection, transaction

SELECTED_SALES = """
    WITH selected AS (
        SELECT * FROM analytics_sale
        WHERE date BETWEEN %(start)s AND %(end)s
          AND (%(product)s IS NULL OR product_id = %(product)s)
          AND (%(market)s IS NULL OR marketplace_id = %(market)s)
    )
"""

PER_SALE = f"""
    {SELECTED_SALES}, costs AS (
        SELECT a.sale_id, SUM(a.quantity * r.unit_cost_kop) AS cogs_kop
        FROM analytics_fifoallocation a
        JOIN analytics_receipt r ON r.id = a.receipt_id
        WHERE a.sale_id IN (SELECT id FROM selected)
        GROUP BY a.sale_id
    ), sales AS (
        SELECT s.*, p.name AS product_name, m.name AS marketplace_name,
               s.quantity * s.unit_price_kop AS revenue_kop, c.cogs_kop,
               s.commission_kop + s.logistics_kop + s.advertising_kop AS expenses_kop
        FROM selected s
        JOIN costs c ON c.sale_id = s.id
        JOIN analytics_product p ON p.id = s.product_id
        JOIN analytics_marketplace m ON m.id = s.marketplace_id
    ), per_sale AS (
        SELECT *, revenue_kop - cogs_kop - expenses_kop AS profit_kop
        FROM sales
    )
"""

SALE_TOTALS = """
           COUNT(*) AS sale_count,
           COALESCE(SUM(revenue_kop), 0) AS revenue_kop,
           COALESCE(SUM(cogs_kop), 0) AS cogs_kop,
           COALESCE(SUM(commission_kop), 0) AS commission_kop,
           COALESCE(SUM(logistics_kop), 0) AS logistics_kop,
           COALESCE(SUM(advertising_kop), 0) AS advertising_kop,
           COALESCE(SUM(expenses_kop), 0) AS expenses_kop,
           COALESCE(SUM(profit_kop), 0) AS profit_kop
    FROM per_sale
"""

LAYERS = """
    WITH consumed AS (
        SELECT a.receipt_id, SUM(a.quantity) AS quantity
        FROM analytics_fifoallocation a
        JOIN analytics_sale s ON s.id = a.sale_id
        WHERE s.date <= %(end)s
        GROUP BY a.receipt_id
    ), balances AS (
        SELECT r.*, p.name AS product_name,
               r.quantity - COALESCE(c.quantity, 0) AS units_left
        FROM analytics_receipt r
        JOIN analytics_product p ON p.id = r.product_id
        LEFT JOIN consumed c ON c.receipt_id = r.id
        WHERE r.date BETWEEN %(start)s AND %(end)s
          AND (%(product)s IS NULL OR r.product_id = %(product)s)
    ), layers AS (
        SELECT *, units_left * unit_cost_kop AS value_kop FROM balances
    )
"""


def _filters(start, end, product_id=None, marketplace_id=None):
    return {
        "start": start or date.min,
        "end": end or date.max,
        "product": product_id,
        "market": marketplace_id,
    }


def _rows(sql, params):
    with connection.cursor() as cursor:
        cursor.execute(sql, params)
        names = [column[0] for column in cursor.description]
        return [dict(zip(names, row)) for row in cursor.fetchall()]


def _margin(row):
    revenue = row["revenue_kop"]
    row["margin"] = row["profit_kop"] / revenue if revenue else None


@transaction.atomic
def sales(start=None, end=None, product_id=None, marketplace_id=None):
    params = _filters(start, end, product_id, marketplace_id)
    rows = _rows(PER_SALE + "SELECT * FROM per_sale ORDER BY date, id", params)
    layers = _rows(
        SELECTED_SALES
        + """
        SELECT a.sale_id, a.receipt_id, r.date AS receipt_date, a.quantity, r.unit_cost_kop
        FROM selected s
        JOIN analytics_fifoallocation a ON a.sale_id = s.id
        JOIN analytics_receipt r ON r.id = a.receipt_id
        ORDER BY r.date, r.id
        """,
        params,
    )
    by_id = {sale["id"]: sale for sale in rows}
    for sale in rows:
        _margin(sale)
        sale["layers"] = []
    for layer in layers:
        by_id[layer.pop("sale_id")]["layers"].append(layer)
    return rows


def receipts(start=None, end=None, product_id=None):
    return _rows(
        LAYERS + "SELECT * FROM layers ORDER BY date, id",
        _filters(start, end, product_id),
    )


def _stock(end):
    layers = _rows(
        LAYERS
        + """
        SELECT *, SUM(units_left) OVER product AS product_units,
               SUM(value_kop) OVER product AS product_value
        FROM layers WHERE units_left > 0
        WINDOW product AS (PARTITION BY product_id)
        ORDER BY product_name, date, id
        """,
        _filters(None, end),
    )
    products = {}
    for layer in layers:
        product_id = layer["product_id"]
        product = products.setdefault(
            product_id,
            {
                "product_id": product_id,
                "product_name": layer["product_name"],
                "units_left": layer.pop("product_units"),
                "value_kop": layer.pop("product_value"),
                "layers": [],
            },
        )
        product["layers"].append(layer)
    return list(products.values())


def _last_transaction():
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT MAX(day) FROM (
                SELECT MAX(date) AS day FROM analytics_receipt
                UNION ALL SELECT MAX(date) FROM analytics_sale
            )
        """)
        return cursor.fetchone()[0]


@transaction.atomic
def report(start=None, end=None):
    def breakdown(columns=""):
        select = f"SELECT {columns}, " if columns else "SELECT "
        group = f"GROUP BY {columns} ORDER BY {columns}" if columns else ""
        rows = _rows(PER_SALE + select + SALE_TOTALS + group, _filters(start, end))
        for row in rows:
            _margin(row)
        return rows

    product = "product_id, product_name"
    marketplace = "marketplace_id, marketplace_name"
    stock = _stock(end)
    return {
        "totals": breakdown()[0],
        "by_product": breakdown(product),
        "by_marketplace": breakdown(marketplace),
        "by_product_marketplace": breakdown(f"{product}, {marketplace}"),
        "stock": stock,
        "stock_value_kop": sum(row["value_kop"] for row in stock),
        "stock_as_of": end or _last_transaction(),
    }
