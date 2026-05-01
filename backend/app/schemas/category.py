import uuid

from pydantic import BaseModel


class CategoryPublic(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    product_count: int
