from django.db import transaction

from .fifo import InsufficientStock, allocate
from .models import FifoAllocation, Product, Receipt, Sale


class StockConflict(InsufficientStock):
    code = "insufficient_stock"

    def __init__(self, sale, available, is_new_sale):
        super().__init__(sale.id, available)
        self.date = sale.date
        self.marketplace_name = sale.marketplace.name
        self.is_new_sale = is_new_sale


@transaction.atomic
def rebuild(product_id):
    fields = ("id", "date", "quantity")
    receipts = list(
        Receipt.objects.filter(product_id=product_id).values_list(*fields, named=True)
    )
    sales = list(
        Sale.objects.filter(product_id=product_id).values_list(*fields, named=True)
    )
    allocations = allocate(receipts, sales)
    FifoAllocation.objects.filter(sale__product_id=product_id).delete()
    FifoAllocation.objects.bulk_create(
        FifoAllocation(sale_id=sale_id, receipt_id=receipt_id, quantity=quantity)
        for sale_id, receipt_id, quantity in allocations
    )


@transaction.atomic
def create_receipt(*, product_name=None, **fields):
    if product_name is not None:
        fields["product"], _ = Product.objects.get_or_create(name=product_name)
    receipt = Receipt.objects.create(**fields)
    rebuild(receipt.product_id)
    return receipt


@transaction.atomic
def create_sale(**fields):
    sale = Sale.objects.create(**fields)
    try:
        rebuild(sale.product_id)
    except InsufficientStock as exc:
        uncovered = Sale.objects.select_related("marketplace").get(pk=exc.sale_id)
        raise StockConflict(uncovered, exc.available, uncovered.id == sale.id) from exc
    return sale
