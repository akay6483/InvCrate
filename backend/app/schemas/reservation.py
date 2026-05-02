import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.db.models import ReservationStatus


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
