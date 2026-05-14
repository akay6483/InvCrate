import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.db.models import Category, Product, ShopSettings, User
from app.db.session import AsyncSessionLocal


REMOVED_HEALTH_FIELD = "secure" + "_mode"


@pytest.mark.asyncio
async def test_health_check_returns_database_status(client: AsyncClient) -> None:
    response = await client.get("/api/v1/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["db_connected"] is True
    assert REMOVED_HEALTH_FIELD not in body
    assert body["environment"] == "development"
    assert body["version"] == "1.0.0"


@pytest.mark.asyncio
async def test_seeded_core_rows_exist() -> None:
    async with AsyncSessionLocal() as session:
        user_count = await session.scalar(select(func.count()).select_from(User))
        product_count = await session.scalar(select(func.count()).select_from(Product))
        category_count = await session.scalar(select(func.count()).select_from(Category))
        settings = await session.get(ShopSettings, 1)

    assert user_count == 3
    assert product_count == 6
    assert category_count == 3
    assert settings is not None
    assert settings.shop_name == "InvCrate Electronics"
