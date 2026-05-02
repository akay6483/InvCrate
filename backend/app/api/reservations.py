import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_customer
from app.db.models import Reservation, User
from app.db.session import get_db
from app.schemas.reservation import ReservationCreate, ReservationOut
from app.services.product_service import build_image_url
from app.services.reservation_service import (
    cancel_reservation,
    create_reservation,
    get_my_reservation,
    list_my_reservations,
)


router = APIRouter(prefix="/api/v1/reservations", tags=["reservations"])


def _to_out(reservation: Reservation) -> ReservationOut:
    product = reservation.product
    return ReservationOut(
        id=reservation.id,
        product_id=reservation.product_id,
        product_name=product.name,
        product_image_url=build_image_url(product.image_path),
        price=float(product.price),
        quantity=reservation.quantity,
        status=reservation.status,
        expires_at=reservation.expires_at,
        created_at=reservation.created_at,
        updated_at=reservation.updated_at,
    )


@router.post("", response_model=ReservationOut, status_code=status.HTTP_201_CREATED)
async def reserve_product(
    reservation_in: ReservationCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> ReservationOut:
    reservation = await create_reservation(
        db,
        user_id=current_user.id,
        product_id=reservation_in.product_id,
        quantity=reservation_in.quantity,
    )
    return _to_out(reservation)


@router.get("/my", response_model=list[ReservationOut])
async def get_my_reservations(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> list[ReservationOut]:
    reservations = await list_my_reservations(db, user_id=current_user.id)
    return [_to_out(reservation) for reservation in reservations]


@router.get("/{reservation_id}", response_model=ReservationOut)
async def get_my_reservation_by_id(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> ReservationOut:
    reservation = await get_my_reservation(
        db,
        reservation_id=reservation_id,
        user_id=current_user.id,
    )
    return _to_out(reservation)


@router.patch("/{reservation_id}/cancel", response_model=ReservationOut)
async def cancel_my_reservation(
    reservation_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> ReservationOut:
    reservation = await cancel_reservation(
        db,
        reservation_id=reservation_id,
        user_id=current_user.id,
    )
    return _to_out(reservation)
