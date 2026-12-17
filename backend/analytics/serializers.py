import re

from django.db.models import F, Sum
from drf_spectacular.utils import inline_serializer
from rest_framework import serializers

from .models import Marketplace, Product, Receipt, Sale
from .services import StockConflict


class FieldErrorSerializer(serializers.Serializer):
    code = serializers.CharField()
    message = serializers.CharField()


def validation_errors_for(serializer):
    return inline_serializer(
        name=f"{serializer.__name__.removesuffix('Serializer')}Errors",
        fields={
            name: FieldErrorSerializer(many=True, required=False)
            for name in (*serializer().fields, "non_field_errors")
        },
    )


class ISODateField(serializers.DateField):
    def to_internal_value(self, value):
        parsed = super().to_internal_value(value)
        if parsed.isoformat() != value:
            self.fail("invalid", format="YYYY-MM-DD")
        return parsed


class PeriodSerializer(serializers.Serializer):
    to = ISODateField(source="end", required=False)

    def get_fields(self):
        fields = super().get_fields()
        fields["from"] = ISODateField(source="start", required=False)
        return fields

    def validate(self, attrs):
        if "start" in attrs and "end" in attrs and attrs["start"] > attrs["end"]:
            raise serializers.ValidationError(
                {"from": "Start date must not exceed end date."}, code="invalid_range"
            )
        return attrs


class ReceiptFilterSerializer(PeriodSerializer):
    product_id = serializers.IntegerField(
        required=False, min_value=1, max_value=2**63 - 1
    )


class SaleFilterSerializer(ReceiptFilterSerializer):
    marketplace_id = serializers.IntegerField(
        required=False, min_value=1, max_value=2**63 - 1
    )


class CatalogItemSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    name = serializers.CharField()


class CatalogSerializer(serializers.Serializer):
    products = CatalogItemSerializer(many=True)
    marketplaces = CatalogItemSerializer(many=True)


class IntegerField(serializers.IntegerField):
    def to_internal_value(self, data):
        if not re.fullmatch(r"-?[0-9]+", str(data)):
            self.fail("invalid")
        return super().to_internal_value(data)


class ExistingIdField(IntegerField):
    def __init__(self, model, **kwargs):
        super().__init__(min_value=1, max_value=2**63 - 1, **kwargs)
        self.model = model

    def run_validators(self, value):
        super().run_validators(value)
        if not self.model.objects.filter(pk=value).exists():
            raise serializers.ValidationError(
                "Unknown identifier.", code="does_not_exist"
            )


class ProductNameField(serializers.CharField):
    def to_internal_value(self, data):
        if not isinstance(data, str):
            self.fail("invalid")
        return super().to_internal_value(data)


MAX_QUANTITY = 2**31 - 1
# NOTE: The browser consumes JSON numbers, so totals must be exact JavaScript integers.
MAX_KOP = 2**53 - 1


class MoneyField(IntegerField):
    def __init__(self):
        super().__init__(min_value=0, max_value=MAX_KOP)


def check_amount(field, amount):
    if amount > MAX_KOP:
        raise serializers.ValidationError(
            {field: "Amount too large."}, code="max_value"
        )


def check_totals(field, additional_costs, *, revenue=None):
    amounts = {
        "expenses": Sum(
            F("commission_kop") + F("logistics_kop") + F("advertising_kop"), default=0
        )
    }
    if revenue is not None:
        amounts["revenue"] = Sum(F("quantity") * F("unit_price_kop"), default=0)
    sales = Sale.objects.aggregate(**amounts)
    if revenue is not None:
        check_amount("unit_price_kop", sales["revenue"] + revenue)
    # NOTE: Any subset of receipt costs can become COGS on a backdated write.
    costs = Receipt.objects.aggregate(
        total=Sum(F("quantity") * F("unit_cost_kop"), default=0)
    )
    check_amount(field, additional_costs + costs["total"] + sales["expenses"])


class ReceiptCreateSerializer(serializers.Serializer):
    product_id = ExistingIdField(Product, required=False)
    product_name = ProductNameField(
        required=False, max_length=Product._meta.get_field("name").max_length
    )
    date = ISODateField()
    quantity = IntegerField(min_value=1, max_value=MAX_QUANTITY)
    unit_cost_kop = MoneyField()

    def validate(self, attrs):
        if ("product_id" in attrs) == ("product_name" in attrs):
            raise serializers.ValidationError(
                {"product_id": "Provide either a product ID or a name."}, code="invalid"
            )
        check_totals("unit_cost_kop", attrs["quantity"] * attrs["unit_cost_kop"])
        return attrs


class EstimateQuerySerializer(serializers.Serializer):
    product_id = ExistingIdField(Product)
    marketplace_id = ExistingIdField(Marketplace)
    quantity = IntegerField(min_value=1, max_value=MAX_QUANTITY)
    unit_price_kop = MoneyField()

    def validate(self, attrs):
        check_amount("unit_price_kop", attrs["quantity"] * attrs["unit_price_kop"])
        return attrs


class ExpenseFields(serializers.Serializer):
    commission_kop = MoneyField()
    logistics_kop = MoneyField()
    advertising_kop = MoneyField()


class SaleCreateSerializer(EstimateQuerySerializer, ExpenseFields):
    date = ISODateField()

    def validate(self, attrs):
        charges = {key: attrs[key] for key in ExpenseFields().fields}
        check_totals(
            max(charges, key=charges.get),
            sum(charges.values()),
            revenue=attrs["quantity"] * attrs["unit_price_kop"],
        )
        return attrs


class ExpenseEstimateSerializer(ExpenseFields):
    basis = serializers.ChoiceField(choices=("product", "marketplace", "none"))


class CreatedSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    product_id = serializers.IntegerField()


class StockConflictSerializer(serializers.Serializer):
    code = serializers.ChoiceField(choices=(StockConflict.code,))
    available = serializers.IntegerField()
    date = serializers.DateField()
    marketplace_name = serializers.CharField()
    is_new_sale = serializers.BooleanField()


class FinancialsSerializer(serializers.Serializer):
    revenue_kop = serializers.IntegerField()
    cogs_kop = serializers.IntegerField()
    commission_kop = serializers.IntegerField()
    logistics_kop = serializers.IntegerField()
    advertising_kop = serializers.IntegerField()
    expenses_kop = serializers.IntegerField()
    profit_kop = serializers.IntegerField()
    margin = serializers.FloatField(allow_null=True)


class TotalsSerializer(FinancialsSerializer):
    sale_count = serializers.IntegerField()


class ProductFields(serializers.Serializer):
    product_id = serializers.IntegerField()
    product_name = serializers.CharField()


class MarketplaceFields(serializers.Serializer):
    marketplace_id = serializers.IntegerField()
    marketplace_name = serializers.CharField()


class ProductTotalsSerializer(ProductFields, TotalsSerializer):
    pass


class MarketplaceTotalsSerializer(MarketplaceFields, TotalsSerializer):
    pass


class ProductMarketplaceTotalsSerializer(ProductFields, MarketplaceTotalsSerializer):
    pass


class SaleLayerSerializer(serializers.Serializer):
    receipt_id = serializers.IntegerField()
    receipt_date = serializers.DateField()
    quantity = serializers.IntegerField()
    unit_cost_kop = serializers.IntegerField()


class SaleSerializer(ProductFields, MarketplaceFields, FinancialsSerializer):
    id = serializers.IntegerField()
    date = serializers.DateField()
    quantity = serializers.IntegerField()
    unit_price_kop = serializers.IntegerField()
    layers = SaleLayerSerializer(many=True)


class ReceiptSerializer(ProductFields):
    id = serializers.IntegerField()
    date = serializers.DateField()
    quantity = serializers.IntegerField()
    unit_cost_kop = serializers.IntegerField()
    units_left = serializers.IntegerField()
    value_kop = serializers.IntegerField()


class StockSerializer(ProductFields):
    units_left = serializers.IntegerField()
    value_kop = serializers.IntegerField()
    layers = ReceiptSerializer(many=True)


class ReportSerializer(serializers.Serializer):
    totals = TotalsSerializer()
    by_product = ProductTotalsSerializer(many=True)
    by_marketplace = MarketplaceTotalsSerializer(many=True)
    by_product_marketplace = ProductMarketplaceTotalsSerializer(many=True)
    stock = StockSerializer(many=True)
    stock_value_kop = serializers.IntegerField()
    stock_as_of = serializers.DateField(allow_null=True)
