from django.db import transaction
from drf_spectacular.utils import extend_schema
from rest_framework.decorators import api_view, parser_classes
from rest_framework.parsers import JSONParser
from rest_framework.response import Response

from . import estimates, reports, services
from .models import Marketplace, Product
from .serializers import (
    CatalogSerializer,
    CreatedSerializer,
    EstimateQuerySerializer,
    ExpenseEstimateSerializer,
    PeriodSerializer,
    ReceiptCreateSerializer,
    ReceiptFilterSerializer,
    ReceiptSerializer,
    ReportSerializer,
    SaleCreateSerializer,
    SaleFilterSerializer,
    SaleSerializer,
    StockConflictSerializer,
    check_amount,
    validation_errors_for,
)


def filters(request, serializer):
    query = serializer(data=request.query_params.dict())
    query.is_valid(raise_exception=True)
    return query.validated_data


@transaction.atomic
def create(request, serializer, save):
    data = serializer(data=request.data)
    data.is_valid(raise_exception=True)
    record = save(**data.validated_data)
    return Response(CreatedSerializer(record).data, status=201)


@extend_schema(responses=CatalogSerializer)
@api_view(["GET"])
def catalog(request):
    items = {
        "products": Product.objects.order_by("name"),
        "marketplaces": Marketplace.objects.order_by("name"),
    }
    return Response(CatalogSerializer(items).data)


@extend_schema(
    parameters=[EstimateQuerySerializer],
    responses={
        200: ExpenseEstimateSerializer,
        400: validation_errors_for(EstimateQuerySerializer),
    },
)
@api_view(["GET"])
def expense_estimate(request):
    result = estimates.estimate(**filters(request, EstimateQuerySerializer))
    check_amount("unit_price_kop", result["commission_kop"])
    check_amount("quantity", result["logistics_kop"] + result["advertising_kop"])
    return Response(ExpenseEstimateSerializer(result).data)


@extend_schema(
    parameters=[PeriodSerializer],
    responses={200: ReportSerializer, 400: validation_errors_for(PeriodSerializer)},
)
@api_view(["GET"])
def report(request):
    result = reports.report(**filters(request, PeriodSerializer))
    return Response(ReportSerializer(result).data)


@extend_schema(
    methods=["GET"],
    parameters=[SaleFilterSerializer],
    responses={
        200: SaleSerializer(many=True),
        400: validation_errors_for(SaleFilterSerializer),
    },
)
@extend_schema(
    methods=["POST"],
    request=SaleCreateSerializer,
    responses={
        201: CreatedSerializer,
        400: validation_errors_for(SaleCreateSerializer),
        409: StockConflictSerializer,
    },
)
@api_view(["GET", "POST"])
@parser_classes([JSONParser])
def sales(request):
    if request.method == "POST":
        try:
            return create(request, SaleCreateSerializer, services.create_sale)
        except services.StockConflict as exc:
            return Response(StockConflictSerializer(exc).data, status=409)
    result = reports.sales(**filters(request, SaleFilterSerializer))
    return Response(SaleSerializer(result, many=True).data)


@extend_schema(
    methods=["GET"],
    parameters=[ReceiptFilterSerializer],
    responses={
        200: ReceiptSerializer(many=True),
        400: validation_errors_for(ReceiptFilterSerializer),
    },
)
@extend_schema(
    methods=["POST"],
    request=ReceiptCreateSerializer,
    responses={
        201: CreatedSerializer,
        400: validation_errors_for(ReceiptCreateSerializer),
    },
)
@api_view(["GET", "POST"])
@parser_classes([JSONParser])
def receipts(request):
    if request.method == "POST":
        return create(request, ReceiptCreateSerializer, services.create_receipt)
    result = reports.receipts(**filters(request, ReceiptFilterSerializer))
    return Response(ReceiptSerializer(result, many=True).data)
