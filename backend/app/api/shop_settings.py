from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.session import get_db
from app.schemas.shop_settings import ShopSettingsPublic
from app.services.shop_settings_service import get_public_shop_settings


router = APIRouter(prefix="/api/v1/shop-settings", tags=["shop-settings"])


@router.get("", response_model=ShopSettingsPublic)
async def get_shop_settings(db: AsyncSession = Depends(get_db)) -> ShopSettingsPublic:
    shop_settings = await get_public_shop_settings(db)
    if shop_settings is None:
        raise HTTPException(status_code=404, detail="Shop settings not found")
    return shop_settings
