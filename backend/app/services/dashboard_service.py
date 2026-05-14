import asyncio
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import (
    AvailabilityStatus,
    EnquiryStatus,
    Product,
    ProductEnquiry,
    ProductStatus,
    Reservation,
    ReservationStatus,
    StockMovement,
)
from app.db.session import AsyncSessionLocal
from app.schemas.inventory import StockMovementOut
from app.services.inventory_service import _to_movement_out


async def get_dashboard_metrics(db: AsyncSession) -> dict[str, Any]:
    async def count(model: type, *filters: Any) -> int:
        async with AsyncSessionLocal() as count_session:
            result = await count_session.execute(
                select(func.count()).select_from(model).where(*filters)
            )
            return int(result.scalar_one())

    (
        total_products,
        active_products,
        hidden_products,
        out_of_stock,
        low_stock,
        pending_reservations,
        approved_reservations,
        rejected_reservations,
        completed_reservations,
        unread_enquiries,
    ) = await asyncio.gather(
        count(Product),
        count(Product, Product.status == ProductStatus.active),
        count(Product, Product.status == ProductStatus.hidden),
        count(Product, Product.availability == AvailabilityStatus.out_of_stock),
        count(Product, Product.availability == AvailabilityStatus.low_stock),
        count(Reservation, Reservation.status == ReservationStatus.pending),
        count(Reservation, Reservation.status == ReservationStatus.approved),
        count(Reservation, Reservation.status == ReservationStatus.rejected),
        count(Reservation, Reservation.status == ReservationStatus.completed),
        count(ProductEnquiry, ProductEnquiry.status == EnquiryStatus.unread),
    )

    movements_result = await db.execute(
        select(StockMovement)
        .options(selectinload(StockMovement.product), selectinload(StockMovement.user))
        .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        .limit(10)
    )
    recent_movements: list[StockMovementOut] = [
        _to_movement_out(movement) for movement in movements_result.scalars().all()
    ]

    return {
        "total_products": total_products,
        "active_products": active_products,
        "hidden_products": hidden_products,
        "out_of_stock_count": out_of_stock,
        "low_stock_count": low_stock,
        "pending_reservations": pending_reservations,
        "approved_reservations": approved_reservations,
        "rejected_reservations": rejected_reservations,
        "completed_reservations": completed_reservations,
        "unread_enquiries": unread_enquiries,
        "recent_stock_movements": recent_movements,
    }
