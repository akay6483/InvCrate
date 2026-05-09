import uuid
import re

from pydantic import BaseModel, field_validator


class CategoryPublic(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    product_count: int


class CategoryCreate(BaseModel):
    name: str
    slug: str
    description: str | None = None

    @field_validator("slug")
    @classmethod
    def slug_format(cls, value: str) -> str:
        if not re.fullmatch(r"[a-z0-9-]{2,80}", value):
            raise ValueError("Slug must be lowercase letters, digits, and hyphens only")
        return value
