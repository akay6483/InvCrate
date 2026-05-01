from pydantic import BaseModel


class ShopSettingsPublic(BaseModel):
    shop_name: str
    tagline: str | None
    about: str | None
    address: str | None
    phone: str | None
    contact_email: str | None
    opening_hours: str | None
    logo_url: str | None
