from operator import attrgetter


class InsufficientStock(Exception):
    def __init__(self, sale_id, available):
        self.sale_id = sale_id
        self.available = available
        super().__init__(sale_id, available)


def allocate(receipts, sales):
    chronological = attrgetter("date", "id")
    layers = iter(sorted(receipts, key=chronological))
    remaining = 0
    allocations = []
    for sale in sorted(sales, key=chronological):
        needed = sale.quantity
        while needed:
            if not remaining:
                layer = next(layers, None)
                if layer is None or layer.date > sale.date:
                    raise InsufficientStock(sale.id, sale.quantity - needed)
                remaining = layer.quantity
            used = min(needed, remaining)
            allocations.append((sale.id, layer.id, used))
            needed -= used
            remaining -= used
    return allocations
