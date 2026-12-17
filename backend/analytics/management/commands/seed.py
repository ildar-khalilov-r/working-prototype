import json
from pathlib import Path

from django.core.management.base import BaseCommand
from django.db import transaction

from analytics.models import Marketplace, Product, Receipt, Sale
from analytics.services import create_receipt, create_sale


class Command(BaseCommand):
    def add_arguments(self, parser):
        parser.add_argument("--reset", action="store_true")

    @transaction.atomic
    def handle(self, *args, reset, **options):
        if reset:
            Sale.objects.all().delete()
            Receipt.objects.all().delete()
            Product.objects.all().delete()
            Marketplace.objects.all().delete()
        elif Product.objects.exists() or Marketplace.objects.exists():
            return

        path = Path(__file__).resolve().parents[2] / "seed.json"
        data = json.loads(path.read_text(encoding="utf-8"))
        for row in data["receipts"]:
            product, _ = Product.objects.get_or_create(name=row.pop("product"))
            create_receipt(product=product, **row)
        for row in data["sales"]:
            product = Product.objects.get(name=row.pop("product"))
            market, _ = Marketplace.objects.get_or_create(name=row.pop("marketplace"))
            create_sale(product=product, marketplace=market, **row)
