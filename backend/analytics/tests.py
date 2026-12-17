from datetime import date
from unittest.mock import patch

from django.core.management import call_command
from django.test import TestCase

from .fifo import InsufficientStock
from .models import FifoAllocation, Marketplace, Product, Receipt, Sale
from .services import create_receipt, create_sale


def ledger():
    return [
        list(model.objects.order_by("id").values())
        for model in (Product, Marketplace, Receipt, Sale, FifoAllocation)
    ]


class EmptyReportTests(TestCase):
    def test_empty_report(self):
        response = self.client.get("/api/report/")
        self.assertEqual(response.status_code, 200)
        report = response.json()
        self.assertIsNone(report["stock_as_of"])
        self.assertEqual(report["stock_value_kop"], 0)
        self.assertIsNone(report["totals"].pop("margin"))
        self.assertEqual(set(report["totals"].values()), {0})

    def test_receipt_is_available_on_its_date_but_not_before(self):
        product = Product.objects.create(name="A")
        marketplace = Marketplace.objects.create(name="Ozon")
        day = date(2026, 12, 2)
        receipt = create_receipt(product=product, date=day, quantity=1, unit_cost_kop=5)
        fields = {
            "product": product,
            "marketplace": marketplace,
            "quantity": 1,
            "unit_price_kop": 0,
        }
        with self.assertRaises(InsufficientStock) as error:
            create_sale(date=date(2026, 12, 1), **fields)
        self.assertEqual(error.exception.available, 0)
        sale = create_sale(date=day, **fields)
        self.assertEqual(FifoAllocation.objects.get(sale=sale).receipt, receipt)
        totals = self.client.get("/api/report/").json()["totals"]
        self.assertEqual(totals["profit_kop"], -5)
        self.assertIsNone(totals["margin"])


class SeededReportTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed")
        cls.product = Product.objects.get(name="Product A")

    def test_seed_and_reset(self):
        # NOTE: Reset creates new primary keys for breakdown rows and layers.
        def without_ids(row):
            return {k: v for k, v in row.items() if k != "id" and not k.endswith("_id")}

        initial = ledger()
        self.assertEqual([len(rows) for rows in initial], [2, 2, 3, 3, 4])
        report = self.client.get("/api/report/").json(object_hook=without_ids)
        call_command("seed")
        self.assertEqual(ledger(), initial)
        create_receipt(
            product=self.product, date=date(2026, 12, 8), quantity=1, unit_cost_kop=1
        )
        call_command("seed", reset=True)
        self.assertEqual([len(rows) for rows in ledger()], [2, 2, 3, 3, 4])
        restored = self.client.get("/api/report/").json(object_hook=without_ids)
        self.assertEqual(restored, report)

    def test_shared_fifo_across_marketplaces(self):
        layers = FifoAllocation.objects.filter(sale__product=self.product).order_by(
            "sale__date", "receipt__date"
        )
        self.assertEqual(
            list(
                layers.values_list(
                    "sale__date", "receipt__date", "quantity", "receipt__unit_cost_kop"
                )
            ),
            [
                (date(2026, 12, 5), date(2026, 12, 1), 1, 80_000),
                (date(2026, 12, 5), date(2026, 12, 3), 1, 100_000),
                (date(2026, 12, 6), date(2026, 12, 3), 1, 100_000),
            ],
        )

    def test_headline_figures(self):
        response = self.client.get("/api/report/")
        self.assertEqual(response.status_code, 200)
        report = response.json()
        self.assertEqual(
            report["totals"],
            {
                "sale_count": 3,
                "revenue_kop": 690_000,
                "cogs_kop": 400_000,
                "commission_kop": 69_000,
                "logistics_kop": 27_000,
                "advertising_kop": 33_000,
                "expenses_kop": 129_000,
                "profit_kop": 161_000,
                "margin": 161_000 / 690_000,
            },
        )
        self.assertEqual(report["stock_value_kop"], 280_000)
        self.assertEqual(report["stock_as_of"], "2026-12-07")

    def test_breakdowns(self):
        report = self.client.get("/api/report/").json()
        for section, expected in {
            "by_product": {
                ("Product A", None): (450_000, 280_000, 85_000, 85_000),
                ("Product B", None): (240_000, 120_000, 44_000, 76_000),
            },
            "by_marketplace": {
                (None, "Ozon"): (540_000, 300_000, 99_000, 141_000),
                (None, "WB"): (150_000, 100_000, 30_000, 20_000),
            },
            "by_product_marketplace": {
                ("Product A", "Ozon"): (300_000, 180_000, 55_000, 65_000),
                ("Product A", "WB"): (150_000, 100_000, 30_000, 20_000),
                ("Product B", "Ozon"): (240_000, 120_000, 44_000, 76_000),
            },
        }.items():
            with self.subTest(section=section):
                self.assertEqual(len(report[section]), len(expected))
                figures = {
                    (row.get("product_name"), row.get("marketplace_name")): (
                        row["revenue_kop"],
                        row["cogs_kop"],
                        row["expenses_kop"],
                        row["profit_kop"],
                    )
                    for row in report[section]
                }
                self.assertEqual(figures, expected)
                for row in report[section]:
                    self.assertEqual(
                        row["margin"], row["profit_kop"] / row["revenue_kop"]
                    )

    def test_single_day_includes_earlier_layers_and_excludes_later_sales(self):
        period = {"from": "2026-12-05", "to": "2026-12-05"}
        report = self.client.get("/api/report/", period).json()
        totals = report["totals"]
        self.assertEqual(totals["sale_count"], 1)
        self.assertEqual(totals["revenue_kop"], 300_000)
        self.assertEqual(totals["profit_kop"], 65_000)
        self.assertEqual(report["stock_as_of"], "2026-12-05")
        self.assertEqual(report["stock_value_kop"], 500_000)
        self.assertCountEqual(
            [
                (row["product_name"], row["units_left"], row["value_kop"])
                for row in report["stock"]
            ],
            [("Product A", 2, 200_000), ("Product B", 5, 300_000)],
        )
        self.assertCountEqual(
            [
                (layer["date"], layer["units_left"])
                for row in report["stock"]
                for layer in row["layers"]
            ],
            [("2026-12-03", 2), ("2026-12-04", 5)],
        )
        self.assertEqual(self.client.get("/api/receipts/", period).json(), [])
        (sale,) = self.client.get("/api/sales/", period).json()
        self.assertEqual(sale["cogs_kop"], 180_000)
        self.assertEqual(sale["profit_kop"], 65_000)
        self.assertEqual(
            [
                (row["receipt_date"], row["quantity"], row["unit_cost_kop"])
                for row in sale["layers"]
            ],
            [("2026-12-01", 1, 80_000), ("2026-12-03", 1, 100_000)],
        )

    def test_no_sales_with_open_bounds(self):
        for params, as_of, stock in [
            ({"to": "2026-12-03"}, "2026-12-03", 380_000),
            ({"from": "2026-12-08"}, "2026-12-07", 280_000),
        ]:
            with self.subTest(params=params):
                report = self.client.get("/api/report/", params).json()
                self.assertEqual(report["stock_as_of"], as_of)
                self.assertEqual(report["stock_value_kop"], stock)
                self.assertIsNone(report["totals"].pop("margin"))
                self.assertEqual(set(report["totals"].values()), {0})
                for key in ("by_product", "by_marketplace", "by_product_marketplace"):
                    self.assertEqual(report[key], [])

    def test_transaction_filters(self):
        product = self.product.id
        ozon = Marketplace.objects.get(name="Ozon").id
        filters = {"product_id": product, "marketplace_id": ozon}
        (sale,) = self.client.get("/api/sales/", filters).json()
        self.assertEqual(sale["date"], "2026-12-05")
        filters = {"product_id": product, "from": "2026-12-03", "to": "2026-12-05"}
        (receipt,) = self.client.get("/api/receipts/", filters).json()
        self.assertEqual(receipt["id"], sale["layers"][1]["receipt_id"])
        self.assertEqual(receipt["units_left"], 2)
        self.assertEqual(receipt["value_kop"], 200_000)

    def test_period_errors_return_field_codes(self):
        for endpoint in ("report", "sales", "receipts"):
            for params, field, code in [
                ({"from": "2026-12-06", "to": "2026-12-05"}, "from", "invalid_range"),
                ({"from": "2026-02-29"}, "from", "invalid"),
                ({"to": "20261205"}, "to", "invalid"),
                ({"to": "not-a-date"}, "to", "invalid"),
                ({"from": ""}, "from", "invalid"),
            ]:
                with self.subTest(endpoint=endpoint, params=params):
                    response = self.client.get(f"/api/{endpoint}/", params)
                    self.assertEqual(response.status_code, 400)
                    body = response.json()
                    self.assertEqual(set(body), {field})
                    (error,) = body[field]
                    self.assertEqual(set(error), {"code", "message"})
                    self.assertEqual(error["code"], code)
                    self.assertTrue(error["message"])

    def test_backdated_receipt_rebuilds_only_its_product(self):
        other = FifoAllocation.objects.filter(sale__product__name="Product B").values()
        before = other.get()
        response = self.client.post(
            "/api/receipts/",
            {
                "product_id": self.product.id,
                "date": "2026-12-02",
                "quantity": 1,
                "unit_cost_kop": 50_000,
            },
            content_type="application/json",
        )
        self.assertEqual(response.status_code, 201)
        report = self.client.get("/api/report/").json()
        self.assertEqual(report["totals"]["cogs_kop"], 350_000)
        self.assertEqual(report["totals"]["profit_kop"], 211_000)
        self.assertEqual(report["stock_value_kop"], 380_000)
        self.assertEqual(other.get(), before)

    def test_backdated_sale_cannot_take_stock_from_a_later_sale(self):
        before = ledger()
        later = Sale.objects.get(date=date(2026, 12, 6))
        with self.assertRaises(InsufficientStock) as error:
            create_sale(
                product=self.product,
                marketplace=Marketplace.objects.get(name="Ozon"),
                date=date(2026, 12, 4),
                quantity=2,
                unit_price_kop=150_000,
            )
        self.assertEqual(error.exception.sale_id, later.id)
        self.assertEqual(error.exception.available, 0)
        self.assertEqual(ledger(), before)


class RecordApiTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("seed")
        cls.product = Product.objects.get(name="Product A").id
        cls.ozon = Marketplace.objects.get(name="Ozon").id
        cls.sale = {
            "date": "2026-12-08",
            "product_id": cls.product,
            "marketplace_id": cls.ozon,
            "quantity": 2,
            "unit_price_kop": 150_000,
            "commission_kop": 30_000,
            "logistics_kop": 10_000,
            "advertising_kop": 15_000,
        }
        cls.receipt = {
            "date": "2026-12-08",
            "product_name": "Product C",
            "quantity": 2,
            "unit_cost_kop": 501,
        }

    def post(self, endpoint, data):
        return self.client.post(
            f"/api/{endpoint}/", data, content_type="application/json"
        )

    def test_shortages_identify_the_affected_sale_and_leave_every_row_intact(self):
        before = ledger()
        for day, short_day, market, available, is_new in [
            ("08", "08", "Ozon", 1, True),
            ("02", "02", "Ozon", 1, True),
            ("04", "06", "WB", 0, False),
        ]:
            with self.subTest(day=day):
                response = self.post("sales", self.sale | {"date": f"2026-12-{day}"})
                self.assertEqual(response.status_code, 409)
                self.assertEqual(
                    response.json(),
                    {
                        "code": "insufficient_stock",
                        "available": available,
                        "date": f"2026-12-{short_day}",
                        "marketplace_name": market,
                        "is_new_sale": is_new,
                    },
                )
                self.assertEqual(ledger(), before)

    def test_invalid_records_return_field_codes_without_writes(self):
        before = ledger()
        for field, value in [
            ("quantity", 0),
            ("quantity", -1),
            ("quantity", 1.5),
            ("quantity", True),
            ("quantity", 2**63),
            ("date", "2026-02-29"),
            ("date", "20261208"),
            ("product_id", 999),
            ("product_id", "1.0"),
            ("product_id", 2**63),
            ("marketplace_id", 999),
            ("marketplace_id", 2**63),
            ("unit_price_kop", -1),
            ("unit_price_kop", 2**52),
            ("commission_kop", -1),
            ("commission_kop", 2**53),
            ("logistics_kop", -1),
            ("advertising_kop", -1),
            ("product_name", "  "),
            ("product_name", 123),
            ("unit_cost_kop", -1),
            ("unit_cost_kop", 2**52),
        ]:
            with self.subTest(field=field, value=value):
                if field in ("product_name", "unit_cost_kop"):
                    response = self.post("receipts", self.receipt | {field: value})
                else:
                    response = self.post("sales", self.sale | {field: value})
                self.assertEqual(response.status_code, 400)
                body = response.json()
                self.assertEqual(set(body), {field})
                (error,) = body[field]
                self.assertTrue(error["code"])
                self.assertTrue(error["message"])
        self.assertEqual(ledger(), before)

    def test_large_totals_and_estimates_keep_integer_precision(self):
        cost = 8_900_000_000_000_001
        receipt = self.receipt | {"quantity": 1, "unit_cost_kop": cost}
        self.assertEqual(self.post("receipts", receipt).status_code, 201)
        before = ledger()
        self.assertEqual(self.post("receipts", receipt).status_code, 400)
        self.assertEqual(ledger(), before)
        report = self.client.get("/api/report/").json()
        self.assertEqual(report["stock_value_kop"], cost + 280_000)
        market = Marketplace.objects.create(name="Other").id
        sale = self.sale | {
            "marketplace_id": market,
            "quantity": 1,
            "unit_price_kop": 1,
        }
        self.assertEqual(self.post("sales", sale).status_code, 201)
        response = self.client.get(
            "/api/expense-estimate/",
            {
                "product_id": self.product,
                "marketplace_id": market,
                "quantity": 1,
                "unit_price_kop": 10**12,
            },
        )
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()["unit_price_kop"][0]["code"], "max_value")

    def test_sale_checks_total_revenue_and_costs_before_writing(self):
        limit = 2**53 - 1
        sale = self.sale | {
            "quantity": 1,
            "unit_price_kop": limit - 690_000,
            "commission_kop": limit - 680_000 - 129_000,
            "logistics_kop": 0,
            "advertising_kop": 0,
        }
        before = ledger()
        for field in ("unit_price_kop", "commission_kop"):
            with self.subTest(field=field):
                response = self.post("sales", sale | {field: sale[field] + 1})
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()[field][0]["code"], "max_value")
                self.assertEqual(ledger(), before)
        self.assertEqual(self.post("sales", sale).status_code, 201)
        report = self.client.get("/api/report/").json()
        totals = report["totals"]
        self.assertEqual(totals["revenue_kop"], limit)
        self.assertEqual(
            totals["cogs_kop"] + totals["expenses_kop"] + report["stock_value_kop"],
            limit,
        )

    def test_receipt_requires_one_product_reference(self):
        before = ledger()
        neither = self.receipt.copy()
        del neither["product_name"]
        both = self.receipt | {"product_id": self.product}
        for data in (neither, both):
            with self.subTest(data=data):
                self.assertEqual(self.post("receipts", data).status_code, 400)
        self.assertEqual(ledger(), before)

    def test_failed_rebuild_rolls_back_the_new_product_and_receipt(self):
        before = ledger()
        with (
            patch("analytics.services.rebuild", side_effect=RuntimeError),
            self.assertRaises(RuntimeError),
        ):
            self.post("receipts", self.receipt)
        self.assertEqual(ledger(), before)

    def test_new_product_can_be_sold_from_catalog_with_edited_expenses(self):
        response = self.post("receipts", self.receipt)
        self.assertEqual(response.status_code, 201)
        receipt = response.json()
        product = receipt["product_id"]
        catalog = self.client.get("/api/catalog/").json()
        self.assertIn({"id": product, "name": "Product C"}, catalog["products"])
        self.assertIn({"id": self.ozon, "name": "Ozon"}, catalog["marketplaces"])
        sale = self.sale | {
            "product_id": product,
            "unit_price_kop": 1_000,
            "commission_kop": 1,
            "logistics_kop": 1,
            "advertising_kop": 5,
        }
        response = self.post("sales", sale)
        self.assertEqual(response.status_code, 201)
        (saved,) = self.client.get("/api/sales/", {"product_id": product}).json()
        self.assertEqual(response.json(), {"id": saved["id"], "product_id": product})
        self.assertEqual(saved["layers"][0]["receipt_id"], receipt["id"])
        self.assertEqual(saved["cogs_kop"], 1_002)
        self.assertEqual(saved["profit_kop"], 991)
        self.assert_estimate(product, self.ozon, 1_000, "product", 1, 1, 3)

    def assert_estimate(
        self, product, market, price, basis, commission, logistics, ads, quantity=1
    ):
        response = self.client.get(
            "/api/expense-estimate/",
            {
                "product_id": product,
                "marketplace_id": market,
                "quantity": quantity,
                "unit_price_kop": price,
            },
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {
                "basis": basis,
                "commission_kop": commission,
                "logistics_kop": logistics,
                "advertising_kop": ads,
            },
        )

    def test_estimates_use_product_then_marketplace_then_zero(self):
        wb = Marketplace.objects.get(name="WB").id
        other = Marketplace.objects.create(name="Other").id
        b = Product.objects.get(name="Product B").id
        c = Product.objects.create(name="Product C").id
        self.assert_estimate(
            self.product, self.ozon, 150_000, "product", 15_000, 5_000, 7_500
        )
        self.assert_estimate(b, wb, 150_000, "marketplace", 15_000, 5_000, 10_000)
        self.assert_estimate(
            c, self.ozon, 150_000, "marketplace", 45_000, 16_500, 17_250, quantity=3
        )
        self.assert_estimate(b, other, 150_000, "none", 0, 0, 0)

    def test_zero_historical_revenue_still_allows_per_unit_estimates(self):
        market = Marketplace.objects.create(name="Other").id
        sale = self.sale | {
            "marketplace_id": market,
            "quantity": 1,
            "unit_price_kop": 0,
        }
        self.assertEqual(self.post("sales", sale).status_code, 201)
        self.assert_estimate(self.product, market, 100, "product", 0, 10_000, 15_000)
