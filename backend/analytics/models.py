from django.db import models


class Product(models.Model):
    name = models.CharField(max_length=150, unique=True)


class Marketplace(models.Model):
    name = models.CharField(max_length=150, unique=True)


class Receipt(models.Model):
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    date = models.DateField()
    quantity = models.PositiveIntegerField()
    unit_cost_kop = models.PositiveBigIntegerField()

    class Meta:
        constraints = (
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0), name="receipt_positive_quantity"
            ),
        )


class Sale(models.Model):
    product = models.ForeignKey(Product, on_delete=models.PROTECT)
    marketplace = models.ForeignKey(Marketplace, on_delete=models.PROTECT)
    date = models.DateField()
    quantity = models.PositiveIntegerField()
    unit_price_kop = models.PositiveBigIntegerField()
    commission_kop = models.PositiveBigIntegerField(default=0)
    logistics_kop = models.PositiveBigIntegerField(default=0)
    advertising_kop = models.PositiveBigIntegerField(default=0)

    class Meta:
        constraints = (
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0), name="sale_positive_quantity"
            ),
        )


class FifoAllocation(models.Model):
    sale = models.ForeignKey(Sale, on_delete=models.CASCADE)
    receipt = models.ForeignKey(Receipt, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField()

    class Meta:
        constraints = (
            models.CheckConstraint(
                condition=models.Q(quantity__gt=0), name="allocation_positive_quantity"
            ),
            models.UniqueConstraint(fields=["sale", "receipt"], name="sale_receipt"),
        )
