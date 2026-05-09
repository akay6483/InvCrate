from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, field_validator

from app.db.models import EnquiryStatus


class EnquiryCreate(BaseModel):
    message: str

    @field_validator("message")
    @classmethod
    def validate_message(cls, value: str) -> str:
        if len(value.strip()) < 10:
            raise ValueError("Message must be at least 10 characters")
        if len(value) > 2000:
            raise ValueError("Message cannot exceed 2000 characters")
        return value


class AdminReplyUpdate(BaseModel):
    admin_reply: str | None = None
    status: EnquiryStatus | None = None


class ProductMini(BaseModel):
    id: UUID
    name: str

    model_config = {"from_attributes": True}


class UserMini(BaseModel):
    id: UUID
    email: str
    full_name: str

    model_config = {"from_attributes": True}


class EnquiryOut(BaseModel):
    id: UUID
    product: ProductMini
    message: str
    status: EnquiryStatus
    admin_reply: str | None
    replied_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}


class EnquiryAdminOut(BaseModel):
    id: UUID
    product: ProductMini
    user: UserMini
    message: str
    status: EnquiryStatus
    admin_reply: str | None
    replied_at: datetime | None
    created_at: datetime

    model_config = {"from_attributes": True}
