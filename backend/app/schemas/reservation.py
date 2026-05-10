import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field

from app.db.models import ReservationStatus
from app.schemas.enquiry import UserMini


class ReservationCreate(BaseModel):
    product_id: uuid.UUID
    quantity: int = Field(ge=1)


class ReservationOut(BaseModel):
    model_config = ConfigDict(use_enum_values=True)

    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    product_image_url: str | None
    price: float
    quantity: int
    status: ReservationStatus
    expires_at: datetime | None
    created_at: datetime
    updated_at: datetime


class ProductMiniAdmin(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    sku: str
    name: str
    price: Decimal


class ReservationAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, use_enum_values=True)

    id: uuid.UUID
    status: ReservationStatus
    quantity: int
    expires_at: datetime | None
    created_at: datetime
    updated_at: datetime
    product: ProductMiniAdmin
    customer: UserMini
    product_total_stock: int
    product_reserved_qty: int
    product_available_qty: int
