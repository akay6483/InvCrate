import uuid
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import (
    Product,
    ProductStatus,
    Reservation,
    ReservationStatus,
    ShopSettings,
    StockMovement,
    StockMovementType,
)
from app.services.product_service import recalculate_availability

DEFAULT_RESERVATION_EXPIRY_HOURS = 48


async def create_reservation(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    product_id: uuid.UUID,
    quantity: int,
) -> Reservation:
    try:
        product = await _lock_active_product(db, product_id)
        available_qty = product.total_stock - product.reserved_qty
        if available_qty < quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Insufficient stock. Requested: {quantity}, Available: {available_qty}",
            )

        product.reserved_qty += quantity
        recalculate_availability(product)

        reservation = Reservation(
            user_id=user_id,
            product_id=product_id,
            quantity=quantity,
            status=ReservationStatus.pending,
            expires_at=await _reservation_expiry(db),
        )
        db.add(reservation)
        db.add(
            StockMovement(
                product_id=product_id,
                user_id=user_id,
                movement_type=StockMovementType.reserved,
                quantity=quantity,
                note="Reserved by customer",
            )
        )

        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await _get_reservation_with_product(db, reservation.id)


async def list_my_reservations(db: AsyncSession, *, user_id: uuid.UUID) -> list[Reservation]:
    result = await db.execute(
        select(Reservation)
        .options(selectinload(Reservation.product))
        .where(Reservation.user_id == user_id)
        .order_by(Reservation.created_at.desc())
    )
    return list(result.scalars().all())


async def get_my_reservation(
    db: AsyncSession,
    *,
    reservation_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Reservation:
    result = await db.execute(
        select(Reservation)
        .options(selectinload(Reservation.product))
        .where(Reservation.id == reservation_id, Reservation.user_id == user_id)
    )
    reservation = result.scalar_one_or_none()
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found",
        )
    return reservation


async def cancel_reservation(
    db: AsyncSession,
    *,
    reservation_id: uuid.UUID,
    user_id: uuid.UUID,
) -> Reservation:
    try:
        result = await db.execute(
            select(Reservation)
            .where(Reservation.id == reservation_id)
            .with_for_update()
        )
        reservation = result.scalar_one_or_none()
        if reservation is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Reservation not found",
            )
        if reservation.user_id != user_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Cannot cancel another user's reservation",
            )
        if reservation.status != ReservationStatus.pending:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Only pending reservations can be cancelled",
            )

        result = await db.execute(
            select(Product)
            .where(Product.id == reservation.product_id)
            .with_for_update()
        )
        product = result.scalar_one()
        product.reserved_qty = max(0, product.reserved_qty - reservation.quantity)
        recalculate_availability(product)

        reservation.status = ReservationStatus.cancelled
        db.add(
            StockMovement(
                product_id=reservation.product_id,
                user_id=user_id,
                movement_type=StockMovementType.released,
                quantity=reservation.quantity,
                note="Reservation cancelled by customer",
            )
        )

        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await _get_reservation_with_product(db, reservation_id)


async def _lock_active_product(db: AsyncSession, product_id: uuid.UUID) -> Product:
    result = await db.execute(
        select(Product)
        .where(Product.id == product_id, Product.status == ProductStatus.active)
        .with_for_update()
    )
    product = result.scalar_one_or_none()
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )
    return product


async def _reservation_expiry(db: AsyncSession) -> datetime:
    settings_row = await db.get(ShopSettings, 1)
    expiry_hours = (
        settings_row.reservation_expiry_hours
        if settings_row is not None
        else DEFAULT_RESERVATION_EXPIRY_HOURS
    )
    return datetime.now(timezone.utc) + timedelta(hours=expiry_hours)


async def _get_reservation_with_product(db: AsyncSession, reservation_id: uuid.UUID) -> Reservation:
    result = await db.execute(
        select(Reservation)
        .options(selectinload(Reservation.product))
        .where(Reservation.id == reservation_id)
    )
    return result.scalar_one()
