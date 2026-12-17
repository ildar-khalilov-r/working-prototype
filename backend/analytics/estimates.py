from django.db import transaction
from django.db.models import F, Sum

from .models import Sale


def _totals(sales):
    return sales.aggregate(
        units=Sum("quantity", default=0),
        revenue=Sum(F("quantity") * F("unit_price_kop"), default=0),
        commission=Sum("commission_kop", default=0),
        logistics=Sum("logistics_kop", default=0),
        advertising=Sum("advertising_kop", default=0),
    )


def _round_half_up(numerator, denominator):
    return (numerator + denominator // 2) // denominator if denominator else 0


@transaction.atomic
def estimate(product_id, marketplace_id, quantity, unit_price_kop):
    sales = Sale.objects.filter(marketplace_id=marketplace_id)
    totals = _totals(sales.filter(product_id=product_id))
    basis = "product"
    if not totals["units"]:
        totals = _totals(sales)
        basis = "marketplace" if totals["units"] else "none"

    return {
        "basis": basis,
        "commission_kop": _round_half_up(
            totals["commission"] * quantity * unit_price_kop, totals["revenue"]
        ),
        "logistics_kop": _round_half_up(
            totals["logistics"] * quantity, totals["units"]
        ),
        "advertising_kop": _round_half_up(
            totals["advertising"] * quantity, totals["units"]
        ),
    }
