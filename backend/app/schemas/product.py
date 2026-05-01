import uuid
from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict

from app.db.models import AvailabilityStatus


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
