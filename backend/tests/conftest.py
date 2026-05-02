import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy import text

from app.core.security import limiter
from app.db.session import AsyncSessionLocal, engine
from app.main import app
from scripts.seed import seed


@pytest_asyncio.fixture(autouse=True)
async def reset_seed() -> None:
    limiter.reset()
    await reset_seed_data()
    await engine.dispose()
    yield
    await engine.dispose()


@pytest_asyncio.fixture
async def client() -> AsyncClient:
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as test_client:
        yield test_client


async def reset_seed_data() -> None:
    async with AsyncSessionLocal() as session:
        await session.execute(
            text(
                """
                TRUNCATE TABLE
                    stock_movements,
                    product_enquiries,
                    reservations,
                    products,
                    categories,
                    users,
                    shop_settings
                RESTART IDENTITY CASCADE
                """
            )
        )
        await session.commit()
    await seed()


@pytest.fixture
def auth_headers_factory(client: AsyncClient):
    async def _auth_headers(email: str, password: str) -> dict[str, str]:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": password},
        )
        assert response.status_code == 200, response.text
        token = response.json()["access_token"]
        return {"Authorization": f"Bearer {token}"}

    return _auth_headers
