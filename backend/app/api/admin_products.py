import uuid

from fastapi import APIRouter, Depends, File, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import User
from app.db.session import get_db
from app.schemas.product import ProductAdminOut, ProductCreate, ProductUpdate
from app.services.product_service import (
    admin_create_product,
    admin_delete_product,
    admin_get_product,
    admin_list_products,
    admin_set_product_image,
    admin_update_product,
)
from app.services.upload_service import delete_image, save_image


router = APIRouter(prefix="/api/v1/admin/products", tags=["admin-products"])


@router.get("", response_model=list[ProductAdminOut])
async def list_products(
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[ProductAdminOut]:
    return await admin_list_products(db)


@router.post("", response_model=ProductAdminOut, status_code=status.HTTP_201_CREATED)
async def create_product(
    product_in: ProductCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_admin),
) -> ProductAdminOut:
    return await admin_create_product(db, product_in, current_user.id)


@router.patch("/{product_id}", response_model=ProductAdminOut)
async def update_product(
    product_id: uuid.UUID,
    product_in: ProductUpdate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ProductAdminOut:
    return await admin_update_product(db, product_id, product_in)


@router.delete("/{product_id}", response_model=ProductAdminOut)
async def delete_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ProductAdminOut:
    return await admin_delete_product(db, product_id)


@router.post("/{product_id}/image", response_model=ProductAdminOut)
async def upload_product_image(
    product_id: uuid.UUID,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> ProductAdminOut:
    await admin_get_product(db, product_id)
    filename = await save_image(file)
    try:
        return await admin_set_product_image(db, product_id, filename)
    except Exception:
        delete_image(filename)
        raise
