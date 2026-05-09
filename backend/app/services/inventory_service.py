import uuid

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import (
    AvailabilityStatus,
    Product,
    StockMovement,
    StockMovementType,
)
from app.schemas.inventory import InventoryItem, StockMovementOut
from app.services.product_service import recalculate_availability

ADDITIVE_TYPES = {StockMovementType.stock_in}
SUBTRACTIVE_TYPES = {StockMovementType.stock_out, StockMovementType.damaged}


def _to_inventory_item(product: Product) -> InventoryItem:
    return InventoryItem(
        id=product.id,
        sku=product.sku,
        name=product.name,
        total_stock=product.total_stock,
        reserved_qty=product.reserved_qty,
        available_qty=product.total_stock - product.reserved_qty,
        availability=product.availability,
        low_stock_threshold=product.low_stock_threshold,
        category_name=product.category.name if product.category else None,
    )


def _to_movement_out(movement: StockMovement) -> StockMovementOut:
    return StockMovementOut(
        id=movement.id,
        product_id=movement.product_id,
        product_name=movement.product.name,
        movement_type=movement.movement_type,
        quantity=movement.quantity,
        note=movement.note,
        actor_email=movement.user.email if movement.user else None,
        created_at=movement.created_at,
    )


async def list_inventory(db: AsyncSession) -> list[InventoryItem]:
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.category))
        .order_by(Product.name)
    )
    return [_to_inventory_item(product) for product in result.scalars().all()]


async def list_low_stock_inventory(db: AsyncSession) -> list[InventoryItem]:
    result = await db.execute(
        select(Product)
        .options(selectinload(Product.category))
        .where(Product.availability == AvailabilityStatus.low_stock)
        .order_by(Product.name)
    )
    return [_to_inventory_item(product) for product in result.scalars().all()]


async def adjust_stock(
    db: AsyncSession,
    *,
    product_id: uuid.UUID,
    quantity: int,
    movement_type: StockMovementType,
    note: str | None,
    actor_id: uuid.UUID,
) -> StockMovementOut:
    try:
        result = await db.execute(
            select(Product)
            .where(Product.id == product_id)
            .with_for_update()
        )
        product = result.scalar_one_or_none()
        if product is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found",
            )

        if movement_type in ADDITIVE_TYPES:
            product.total_stock += quantity
        elif movement_type in SUBTRACTIVE_TYPES:
            new_total = product.total_stock - quantity
            if new_total < product.reserved_qty:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=(
                        "Cannot reduce total stock below reserved quantity "
                        f"({product.reserved_qty} units reserved)"
                    ),
                )
            if new_total < 0:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail="Stock cannot go below zero",
                )
            product.total_stock = new_total

        recalculate_availability(product)
        movement = StockMovement(
            product_id=product_id,
            user_id=actor_id,
            movement_type=movement_type,
            quantity=quantity,
            note=note,
        )
        db.add(movement)
        await db.commit()
    except HTTPException:
        await db.rollback()
        raise
    except Exception:
        await db.rollback()
        raise

    result = await db.execute(
        select(StockMovement)
        .options(selectinload(StockMovement.product), selectinload(StockMovement.user))
        .where(StockMovement.id == movement.id)
    )
    return _to_movement_out(result.scalar_one())


async def list_stock_movements(
    db: AsyncSession,
    *,
    product_id: uuid.UUID | None = None,
    movement_type: StockMovementType | None = None,
) -> list[StockMovementOut]:
    stmt = (
        select(StockMovement)
        .options(selectinload(StockMovement.product), selectinload(StockMovement.user))
        .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
    )
    if product_id is not None:
        stmt = stmt.where(StockMovement.product_id == product_id)
    if movement_type is not None:
        stmt = stmt.where(StockMovement.movement_type == movement_type)

    result = await db.execute(stmt)
    return [_to_movement_out(movement) for movement in result.scalars().all()]
