from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.db.models import ShopSettings
from app.schemas.shop_settings import ShopSettingsPublic


def _asset_url(path: str | None) -> str | None:
    if path is None:
        return None
    return f"{settings.BASE_URL.rstrip('/')}/{path.lstrip('/')}"


async def get_public_shop_settings(db: AsyncSession) -> ShopSettingsPublic | None:
    shop_settings = await db.scalar(select(ShopSettings).where(ShopSettings.id == 1))
    if shop_settings is None:
        return None

    return ShopSettingsPublic(
        shop_name=shop_settings.shop_name,
        tagline=shop_settings.tagline,
        about=shop_settings.about,
        address=shop_settings.address,
        phone=shop_settings.phone,
        contact_email=shop_settings.contact_email,
        opening_hours=shop_settings.opening_hours,
        logo_url=_asset_url(shop_settings.logo_path),
    )
