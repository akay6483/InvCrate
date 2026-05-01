from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.category import CategoryPublic
from app.services.category_service import list_public_categories


router = APIRouter(prefix="/api/v1/categories", tags=["categories"])


@router.get("", response_model=list[CategoryPublic])
async def list_categories(db: AsyncSession = Depends(get_db)) -> list[CategoryPublic]:
    return await list_public_categories(db)
