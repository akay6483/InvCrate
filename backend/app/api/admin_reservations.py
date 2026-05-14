import uuid

from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import Product, Reservation, ReservationStatus, User
from app.db.session import get_db
from app.schemas.enquiry import UserMini
from app.schemas.reservation import ProductMiniAdmin, ReservationAdminOut
from app.services.admin_reservation_service import (
    admin_get_reservation,
    admin_get_reservations,
    approve_reservation,
    cancel_reservation_admin,
    complete_reservation,
    reject_reservation,
)


router = APIRouter(prefix="/api/v1/admin/reservations", tags=["admin-reservations"])


def _to_out(reservation: Reservation) -> ReservationAdminOut:
    product: Product = reservation.product
    user: User = reservation.user
    return ReservationAdminOut(
        id=reservation.id,
        status=reservation.status,
        quantity=reservation.quantity,
        expires_at=reservation.expires_at,
        created_at=reservation.created_at,
        updated_at=reservation.updated_at,
        product=ProductMiniAdmin(
            id=product.id,
            sku=product.sku,
            name=product.name,
            price=product.price,
        ),
        customer=UserMini(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
        ),
        product_total_stock=product.total_stock,
        product_reserved_qty=product.reserved_qty,
        product_available_qty=product.total_stock - product.reserved_qty,
    )


@router.get("", response_model=list[ReservationAdminOut])
async def list_reservations(
    status: ReservationStatus | None = None,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[ReservationAdminOut]:
    reservations = await admin_get_reservations(db, status)
    return [_to_out(reservation) for reservation in reservations]


@router.get("/{reservation_id}", response_model=ReservationAdminOut)
async def get_reservation(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ReservationAdminOut:
    return _to_out(await admin_get_reservation(db, reservation_id))


@router.post("/{reservation_id}/approve", response_model=ReservationAdminOut)
async def approve(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ReservationAdminOut:
    return _to_out(await approve_reservation(db, reservation_id))


@router.post("/{reservation_id}/reject", response_model=ReservationAdminOut)
async def reject(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> ReservationAdminOut:
    return _to_out(await reject_reservation(db, reservation_id, current_user.id))


@router.post("/{reservation_id}/complete", response_model=ReservationAdminOut)
async def complete(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> ReservationAdminOut:
    return _to_out(await complete_reservation(db, reservation_id, current_user.id))


@router.post("/{reservation_id}/cancel", response_model=ReservationAdminOut)
async def cancel(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> ReservationAdminOut:
    return _to_out(await cancel_reservation_admin(db, reservation_id, current_user.id))
