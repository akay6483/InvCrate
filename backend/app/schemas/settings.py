from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class ShopSettingsUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    shop_name: str | None = Field(default=None, min_length=1, max_length=255)
    tagline: str | None = Field(default=None, max_length=300)
    about: str | None = None
    address: str | None = None
    phone: str | None = Field(default=None, max_length=30)
    contact_email: EmailStr | None = None
    opening_hours: str | None = Field(default=None, max_length=500)
    maps_url: str | None = Field(default=None, max_length=500)
    reservation_expiry_hours: int | None = Field(default=None, ge=1, le=24 * 30)

    @field_validator("maps_url")
    @classmethod
    def validate_maps_url(cls, value: str | None) -> str | None:
        if value is None or value == "":
            return value
        if not value.startswith(("http://", "https://")):
            raise ValueError("Maps URL must start with http:// or https://")
        return value


class ShopSettingsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    shop_name: str
    tagline: str | None
    about: str | None
    address: str | None
    phone: str | None
    contact_email: str | None
    opening_hours: str | None
    maps_url: str | None
    logo_url: str | None
    reservation_expiry_hours: int
