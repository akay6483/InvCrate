import uuid

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import AvailabilityStatus
from app.db.session import get_db
from app.schemas.product import ProductPublicDetail, ProductPublicListItem
from app.services.product_service import get_public_product, list_public_products


router = APIRouter(prefix="/api/v1/products", tags=["products"])


@router.get("", response_model=list[ProductPublicListItem])
async def list_products(
    category_slug: str | None = None,
    search: str | None = None,
    availability: AvailabilityStatus | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
) -> list[ProductPublicListItem]:
    return await list_public_products(
        db,
        category_slug=category_slug,
        search=search,
        availability=availability,
        skip=skip,
        limit=limit,
    )


@router.get("/{product_id}", response_model=ProductPublicDetail)
async def get_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
) -> ProductPublicDetail:
    product = await get_public_product(db, product_id=product_id)
    if product is None:
        raise HTTPException(status_code=404, detail="Product not found")
    return product
