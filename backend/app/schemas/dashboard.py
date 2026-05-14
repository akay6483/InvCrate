from pydantic import BaseModel

from app.schemas.inventory import StockMovementOut


class DashboardMetrics(BaseModel):
    total_products: int
    active_products: int
    hidden_products: int
    out_of_stock_count: int
    low_stock_count: int
    pending_reservations: int
    approved_reservations: int
    rejected_reservations: int
    completed_reservations: int
    unread_enquiries: int
    recent_stock_movements: list[StockMovementOut]
