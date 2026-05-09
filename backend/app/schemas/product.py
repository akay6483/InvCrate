import uuid
import re
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, field_validator

from app.db.models import AvailabilityStatus, ProductStatus


class ProductPublicListItem(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    id: uuid.UUID
    sku: str
    name: str
    brand: str | None
    price: Decimal
    availability: AvailabilityStatus
    image_url: str | None
    category_name: str | None
    low_stock_threshold: int
    available_qty: int


class ProductPublicDetail(ProductPublicListItem):
    description: str | None
    created_at: datetime
    updated_at: datetime


class ProductCreate(BaseModel):
    sku: str
    name: str
    brand: str | None = None
    description: str | None = None
    price: Decimal
    category_id: uuid.UUID | None = None
    total_stock: int = 0
    low_stock_threshold: int = 5

    @field_validator("sku")
    @classmethod
    def sku_format(cls, value: str) -> str:
        if not re.fullmatch(r"[A-Z0-9-]{3,50}", value):
            raise ValueError(
                "SKU must be 3-50 characters, uppercase letters, digits, and hyphens only"
            )
        return value

    @field_validator("price")
    @classmethod
    def price_positive(cls, value: Decimal) -> Decimal:
        if value <= 0:
            raise ValueError("Price must be greater than zero")
        return value

    @field_validator("total_stock")
    @classmethod
    def stock_non_negative(cls, value: int) -> int:
        if value < 0:
            raise ValueError("Initial stock cannot be negative")
        return value

    @field_validator("low_stock_threshold")
    @classmethod
    def threshold_non_negative(cls, value: int) -> int:
        if value < 0:
            raise ValueError("Low stock threshold cannot be negative")
        return value


class ProductUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    name: str | None = None
    brand: str | None = None
    description: str | None = None
    price: Decimal | None = None
    category_id: uuid.UUID | None = None
    low_stock_threshold: int | None = None
    status: ProductStatus | None = None

    @field_validator("price")
    @classmethod
    def price_positive(cls, value: Decimal | None) -> Decimal | None:
        if value is not None and value <= 0:
            raise ValueError("Price must be greater than zero")
        return value

    @field_validator("low_stock_threshold")
    @classmethod
    def threshold_non_negative(cls, value: int | None) -> int | None:
        if value is not None and value < 0:
            raise ValueError("Low stock threshold cannot be negative")
        return value


class ProductAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, use_enum_values=True)

    id: uuid.UUID
    sku: str
    name: str
    brand: str | None
    description: str | None
    price: Decimal
    status: ProductStatus
    availability: AvailabilityStatus
    total_stock: int
    reserved_qty: int
    available_qty: int
    low_stock_threshold: int
    image_url: str | None
    category_id: uuid.UUID | None
    category_name: str | None
    created_at: datetime
    updated_at: datetime
