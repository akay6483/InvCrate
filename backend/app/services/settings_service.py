from fastapi import UploadFile
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import ShopSettings
from app.services.upload_service import delete_image, save_image


DEFAULT_SHOP_NAME = "InvCrate"
DEFAULT_RESERVATION_EXPIRY_HOURS = 48


async def get_shop_settings(db: AsyncSession) -> ShopSettings:
    settings = await db.scalar(select(ShopSettings).where(ShopSettings.id == 1))
    if settings is None:
        return ShopSettings(
            id=1,
            shop_name=DEFAULT_SHOP_NAME,
            reservation_expiry_hours=DEFAULT_RESERVATION_EXPIRY_HOURS,
        )
    return settings


async def update_shop_settings(db: AsyncSession, updates: dict) -> ShopSettings:
    settings = await db.get(ShopSettings, 1)
    if settings is None:
        settings = ShopSettings(
            id=1,
            shop_name=DEFAULT_SHOP_NAME,
            reservation_expiry_hours=DEFAULT_RESERVATION_EXPIRY_HOURS,
        )
        db.add(settings)

    for field, value in updates.items():
        if hasattr(settings, field):
            setattr(settings, field, value)

    await db.commit()
    await db.refresh(settings)
    return settings


async def upload_shop_logo(db: AsyncSession, file: UploadFile) -> ShopSettings:
    filename = await save_image(file)

    settings = await db.get(ShopSettings, 1)
    if settings is None:
        settings = ShopSettings(
            id=1,
            shop_name=DEFAULT_SHOP_NAME,
            reservation_expiry_hours=DEFAULT_RESERVATION_EXPIRY_HOURS,
        )
        db.add(settings)

    old_logo = settings.logo_path
    settings.logo_path = filename
    await db.commit()

    if old_logo:
        delete_image(old_logo)

    await db.refresh(settings)
    return settings
