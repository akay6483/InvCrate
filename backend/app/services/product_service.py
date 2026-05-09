import uuid

from fastapi import HTTPException, status
from sqlalchemy import or_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.models import (
    AvailabilityStatus,
    Category,
    Product,
    ProductStatus,
    Reservation,
    ReservationStatus,
    StockMovement,
    StockMovementType,
)
from app.schemas.product import (
    ProductAdminOut,
    ProductCreate,
    ProductPublicDetail,
    ProductPublicListItem,
    ProductUpdate,
)
from app.services.upload_service import delete_image


def build_image_url(path: str | None) -> str | None:
    if path is None:
        return None
    if "/" not in path:
        path = f"static/uploads/{path}"
    return f"{settings.BASE_URL.rstrip('/')}/{path.lstrip('/')}"


def recalculate_availability(product: Product) -> None:
    available_qty = product.total_stock - product.reserved_qty
    if available_qty == 0:
        product.availability = AvailabilityStatus.out_of_stock
    elif available_qty <= product.low_stock_threshold:
        product.availability = AvailabilityStatus.low_stock
    else:
        product.availability = AvailabilityStatus.in_stock


def _to_list_item(product: Product) -> ProductPublicListItem:
    return ProductPublicListItem(
        id=product.id,
        sku=product.sku,
        name=product.name,
        brand=product.brand,
        price=product.price,
        availability=product.availability,
        image_url=build_image_url(product.image_path),
        category_name=product.category.name if product.category else None,
        low_stock_threshold=product.low_stock_threshold,
        available_qty=product.total_stock - product.reserved_qty,
    )


def _to_detail(product: Product) -> ProductPublicDetail:
    return ProductPublicDetail(
        **_to_list_item(product).model_dump(),
        description=product.description,
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def _to_admin_out(product: Product) -> ProductAdminOut:
    return ProductAdminOut(
        id=product.id,
        sku=product.sku,
        name=product.name,
        brand=product.brand,
        description=product.description,
        price=product.price,
        status=product.status,
        availability=product.availability,
        total_stock=product.total_stock,
        reserved_qty=product.reserved_qty,
        available_qty=product.total_stock - product.reserved_qty,
        low_stock_threshold=product.low_stock_threshold,
        image_url=build_image_url(product.image_path),
        category_id=product.category_id,
        category_name=product.category.name if product.category else None,
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


async def list_public_products(
    db: AsyncSession,
    *,
    category_slug: str | None = None,
    search: str | None = None,
    availability: AvailabilityStatus | None = None,
    skip: int = 0,
    limit: int = 20,
) -> list[ProductPublicListItem]:
    stmt = (
        select(Product)
        .options(selectinload(Product.category))
        .where(Product.status == ProductStatus.active)
        .offset(skip)
        .limit(limit)
        .order_by(Product.name)
    )

    if category_slug is not None:
        stmt = stmt.join(Product.category).where(Category.slug == category_slug)

    if search is not None:
        search_term = f"%{search}%"
        stmt = stmt.where(
            or_(
                Product.name.ilike(search_term),
                Product.brand.ilike(search_term),
                Product.description.ilike(search_term),
            )
        )

    if availability is not None:
        stmt = stmt.where(Product.availability == availability)

    result = await db.execute(stmt)
    return [_to_list_item(product) for product in result.scalars().all()]


async def get_public_product(
    db: AsyncSession,
    *,
    product_id: uuid.UUID,
) -> ProductPublicDetail | None:
    stmt = (
        select(Product)
        .options(selectinload(Product.category))
        .where(Product.id == product_id, Product.status == ProductStatus.active)
    )
    product = await db.scalar(stmt)
    if product is None:
        return None
    return _to_detail(product)


async def admin_list_products(db: AsyncSession) -> list[ProductAdminOut]:
    result = await db.execute(
        select(Product).options(selectinload(Product.category)).order_by(Product.name)
    )
    return [_to_admin_out(product) for product in result.scalars().all()]


async def admin_get_product(db: AsyncSession, product_id: uuid.UUID) -> Product:
    product = await db.scalar(
        select(Product).options(selectinload(Product.category)).where(Product.id == product_id)
    )
    if product is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")
    return product


async def admin_create_product(
    db: AsyncSession,
    data: ProductCreate,
    actor_id: uuid.UUID,
) -> ProductAdminOut:
    product = Product(
        sku=data.sku,
        name=data.name,
        brand=data.brand,
        description=data.description,
        price=data.price,
        category_id=data.category_id,
        total_stock=data.total_stock,
        reserved_qty=0,
        low_stock_threshold=data.low_stock_threshold,
        status=ProductStatus.active,
    )
    recalculate_availability(product)
    db.add(product)

    if data.total_stock > 0:
        db.add(
            StockMovement(
                product=product,
                user_id=actor_id,
                movement_type=StockMovementType.stock_in,
                quantity=data.total_stock,
                note="Initial stock on product creation",
            )
        )

    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product SKU already exists or category is invalid",
        ) from exc

    return _to_admin_out(await admin_get_product(db, product.id))


async def admin_update_product(
    db: AsyncSession,
    product_id: uuid.UUID,
    data: ProductUpdate,
) -> ProductAdminOut:
    product = await admin_get_product(db, product_id)
    update_data = data.model_dump(exclude_unset=True)
    recalc_needed = "low_stock_threshold" in update_data

    for field, value in update_data.items():
        setattr(product, field, value)

    if recalc_needed:
        recalculate_availability(product)

    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product update conflicts with existing data or invalid category",
        ) from exc

    return _to_admin_out(await admin_get_product(db, product_id))


async def admin_delete_product(db: AsyncSession, product_id: uuid.UUID) -> ProductAdminOut:
    product = await admin_get_product(db, product_id)
    active_reservation = await db.scalar(
        select(Reservation.id)
        .where(
            Reservation.product_id == product_id,
            Reservation.status.in_(
                [ReservationStatus.pending, ReservationStatus.approved]
            ),
        )
        .limit(1)
    )
    if active_reservation is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Product has active reservations",
        )

    product.status = ProductStatus.hidden
    await db.commit()
    return _to_admin_out(await admin_get_product(db, product_id))


async def admin_set_product_image(
    db: AsyncSession,
    product_id: uuid.UUID,
    filename: str,
) -> ProductAdminOut:
    product = await admin_get_product(db, product_id)
    old_filename = product.image_path
    product.image_path = filename

    try:
        await db.commit()
    except Exception:
        await db.rollback()
        raise

    delete_image(old_filename)
    return _to_admin_out(await admin_get_product(db, product_id))
