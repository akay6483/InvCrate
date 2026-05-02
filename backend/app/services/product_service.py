import uuid

from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.config import settings
from app.db.models import AvailabilityStatus, Category, Product, ProductStatus
from app.schemas.product import ProductPublicDetail, ProductPublicListItem


def build_image_url(path: str | None) -> str | None:
    if path is None:
        return None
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
