import uuid

from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import StockMovementType, User
from app.db.session import get_db
from app.schemas.inventory import InventoryItem, StockAdjustRequest, StockMovementOut
from app.services.inventory_service import (
    adjust_stock,
    list_inventory,
    list_low_stock_inventory,
    list_stock_movements,
)


router = APIRouter(prefix="/api/v1/admin", tags=["admin-inventory"])


@router.get("/inventory", response_model=list[InventoryItem])
async def get_inventory(
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[InventoryItem]:
    return await list_inventory(db)


@router.get("/inventory/low-stock", response_model=list[InventoryItem])
async def get_low_stock_inventory(
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[InventoryItem]:
    return await list_low_stock_inventory(db)


@router.post(
    "/stock-movements",
    response_model=StockMovementOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_stock_movement(
    movement_in: StockAdjustRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> StockMovementOut:
    return await adjust_stock(
        db,
        product_id=movement_in.product_id,
        quantity=movement_in.quantity,
        movement_type=StockMovementType(movement_in.movement_type),
        note=movement_in.note,
        actor_id=current_user.id,
    )


@router.get("/stock-movements", response_model=list[StockMovementOut])
async def get_stock_movements(
    product_id: uuid.UUID | None = None,
    movement_type: StockMovementType | None = None,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[StockMovementOut]:
    return await list_stock_movements(
        db,
        product_id=product_id,
        movement_type=movement_type,
    )
