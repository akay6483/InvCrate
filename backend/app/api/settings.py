from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import ShopSettings, User
from app.db.session import get_db
from app.schemas.settings import ShopSettingsOut, ShopSettingsUpdate
from app.services.product_service import build_image_url
from app.services.settings_service import (
    DEFAULT_RESERVATION_EXPIRY_HOURS,
    get_shop_settings,
    update_shop_settings,
    upload_shop_logo,
)


router = APIRouter(prefix="/api/v1", tags=["settings"])


def _to_out(settings: ShopSettings) -> ShopSettingsOut:
    return ShopSettingsOut(
        shop_name=settings.shop_name,
        tagline=settings.tagline,
        about=settings.about,
        address=settings.address,
        phone=settings.phone,
        contact_email=settings.contact_email,
        opening_hours=settings.opening_hours,
        maps_url=settings.maps_url,
        logo_url=build_image_url(settings.logo_path),
        reservation_expiry_hours=(
            settings.reservation_expiry_hours or DEFAULT_RESERVATION_EXPIRY_HOURS
        ),
    )


@router.get("/shop-settings", response_model=ShopSettingsOut)
async def public_shop_settings(db: AsyncSession = Depends(get_db)) -> ShopSettingsOut:
    return _to_out(await get_shop_settings(db))


@router.patch("/admin/shop-settings", response_model=ShopSettingsOut)
async def update_settings(
    body: ShopSettingsUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> ShopSettingsOut:
    settings = await update_shop_settings(db, body.model_dump(exclude_unset=True))
    return _to_out(settings)


@router.post("/admin/shop-settings/logo", response_model=ShopSettingsOut)
async def upload_logo(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> ShopSettingsOut:
    return _to_out(await upload_shop_logo(db, file))
