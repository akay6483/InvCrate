import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.db.models import AvailabilityStatus, StockMovementType


class StockAdjustRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: uuid.UUID
    quantity: int
    movement_type: Literal["stock_in", "stock_out", "adjustment", "damaged"]
    note: str | None = Field(default=None, min_length=1, max_length=500)

    @field_validator("quantity")
    @classmethod
    def qty_positive(cls, value: int) -> int:
        if value < 1:
            raise ValueError("Quantity must be at least 1")
        return value


class StockMovementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True, use_enum_values=True)

    id: uuid.UUID
    product_id: uuid.UUID
    product_name: str
    movement_type: StockMovementType
    quantity: int
    note: str | None
    actor_email: str | None
    created_at: datetime


class InventoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True, use_enum_values=True)

    id: uuid.UUID
    sku: str
    name: str
    total_stock: int
    reserved_qty: int
    available_qty: int
    availability: AvailabilityStatus
    low_stock_threshold: int
    category_name: str | None
