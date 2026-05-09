from fastapi import APIRouter, Depends, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import User
from app.db.session import get_db
from app.schemas.category import CategoryCreate, CategoryPublic
from app.services.category_service import admin_create_category, admin_list_categories


router = APIRouter(prefix="/api/v1/admin/categories", tags=["admin-categories"])


@router.get("", response_model=list[CategoryPublic])
async def list_categories(
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> list[CategoryPublic]:
    return await admin_list_categories(db)


@router.post("", response_model=CategoryPublic, status_code=status.HTTP_201_CREATED)
async def create_category(
    category_in: CategoryCreate,
    db: AsyncSession = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> CategoryPublic:
    return await admin_create_category(db, category_in)
