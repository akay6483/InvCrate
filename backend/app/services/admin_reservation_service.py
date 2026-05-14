import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import (
    Product,
    Reservation,
    ReservationStatus,
    StockMovement,
    StockMovementType,
)
from app.services.product_service import recalculate_availability


async def admin_get_reservations(
    db: AsyncSession,
    reservation_status: ReservationStatus | None = None,
) -> list[Reservation]:
    stmt = (
        select(Reservation)
        .options(selectinload(Reservation.product), selectinload(Reservation.user))
        .order_by(Reservation.created_at.desc(), Reservation.id.desc())
    )
    if reservation_status is not None:
        stmt = stmt.where(Reservation.status == reservation_status)

    result = await db.execute(stmt)
    return list(result.scalars().all())


async def admin_get_reservation(
    db: AsyncSession,
    reservation_id: uuid.UUID,
) -> Reservation:
    reservation = await _get_reservation_with_details(db, reservation_id)
    if reservation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Reservation not found",
        )
    return reservation


async def approve_reservation(
    db: AsyncSession,
    reservation_id: uuid.UUID,
) -> Reservation:
    try:
        reservation = await _lock_reservation(db, reservation_id)
        _assert_status(reservation, ReservationStatus.pending)

        reservation.status = ReservationStatus.approved
        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await admin_get_reservation(db, reservation_id)


async def reject_reservation(
    db: AsyncSession,
    reservation_id: uuid.UUID,
    actor_id: uuid.UUID,
) -> Reservation:
    try:
        reservation = await _lock_reservation(db, reservation_id)
        _assert_status(reservation, ReservationStatus.pending)

        product = await _lock_product(db, reservation.product_id)
        _release_reserved_stock(product, reservation.quantity)
        reservation.status = ReservationStatus.rejected
        db.add(
            StockMovement(
                product_id=reservation.product_id,
                user_id=actor_id,
                movement_type=StockMovementType.released,
                quantity=reservation.quantity,
                note="Reservation rejected by admin",
            )
        )

        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await admin_get_reservation(db, reservation_id)


async def cancel_reservation_admin(
    db: AsyncSession,
    reservation_id: uuid.UUID,
    actor_id: uuid.UUID,
) -> Reservation:
    try:
        reservation = await _lock_reservation(db, reservation_id)
        if reservation.status not in (ReservationStatus.pending, ReservationStatus.approved):
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Only pending or approved reservations can be cancelled",
            )

        product = await _lock_product(db, reservation.product_id)
        _release_reserved_stock(product, reservation.quantity)
        reservation.status = ReservationStatus.cancelled
        db.add(
            StockMovement(
                product_id=reservation.product_id,
                user_id=actor_id,
                movement_type=StockMovementType.released,
                quantity=reservation.quantity,
                note="Reservation cancelled by admin",
            )
        )

        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await admin_get_reservation(db, reservation_id)


async def complete_reservation(
    db: AsyncSession,
    reservation_id: uuid.UUID,
    actor_id: uuid.UUID,
) -> Reservation:
    try:
        reservation = await _lock_reservation(db, reservation_id)
        _assert_status(reservation, ReservationStatus.approved)

        product = await _lock_product(db, reservation.product_id)
        if product.total_stock < reservation.quantity:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot complete reservation because product total stock is too low",
            )

        product.reserved_qty = max(0, product.reserved_qty - reservation.quantity)
        product.total_stock -= reservation.quantity
        recalculate_availability(product)
        reservation.status = ReservationStatus.completed
        db.add(
            StockMovement(
                product_id=reservation.product_id,
                user_id=actor_id,
                movement_type=StockMovementType.stock_out,
                quantity=reservation.quantity,
                note="Reservation completed by admin",
            )
        )

        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    return await admin_get_reservation(db, reservation_id)


async def _lock_reservation(db: AsyncSession, reservation_id: uuid.UUID) -> Reservation:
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
    return reservation


async def _lock_product(db: AsyncSession, product_id: uuid.UUID) -> Product:
    result = await db.execute(
        select(Product)
        .where(Product.id == product_id)
        .with_for_update()
    )
    return result.scalar_one()


async def _get_reservation_with_details(
    db: AsyncSession,
    reservation_id: uuid.UUID,
) -> Reservation | None:
    result = await db.execute(
        select(Reservation)
        .options(selectinload(Reservation.product), selectinload(Reservation.user))
        .where(Reservation.id == reservation_id)
    )
    return result.scalar_one_or_none()


def _assert_status(reservation: Reservation, expected: ReservationStatus) -> None:
    if reservation.status != expected:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=(
                f"Action not allowed. Reservation is currently "
                f"'{reservation.status.value}', expected '{expected.value}'."
            ),
        )


def _release_reserved_stock(product: Product, quantity: int) -> None:
    product.reserved_qty = max(0, product.reserved_qty - quantity)
    recalculate_availability(product)
