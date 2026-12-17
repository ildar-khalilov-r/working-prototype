from django.urls import path

from analytics import views

urlpatterns = [
    path("api/catalog/", views.catalog, name="catalog"),
    path("api/expense-estimate/", views.expense_estimate, name="expense-estimate"),
    path("api/report/", views.report, name="report"),
    path("api/sales/", views.sales, name="sales"),
    path("api/receipts/", views.receipts, name="receipts"),
]
