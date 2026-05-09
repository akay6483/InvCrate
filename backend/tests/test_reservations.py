import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.db.models import Product, Reservation, StockMovement, StockMovementType
from app.db.session import AsyncSessionLocal


pytestmark = pytest.mark.usefixtures("reset_seed")


async def product_by_sku(sku: str) -> Product:
    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == sku))
        assert product is not None
        return product


async def movement_count(product_id: uuid.UUID, movement_type: StockMovementType) -> int:
    async with AsyncSessionLocal() as session:
        count = await session.scalar(
            select(func.count())
            .select_from(StockMovement)
            .where(
                StockMovement.product_id == product_id,
                StockMovement.movement_type == movement_type,
            )
        )
        return int(count or 0)


@pytest.mark.asyncio
async def test_guest_cannot_create_reservation(client: AsyncClient) -> None:
    product = await product_by_sku("PHN-001")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_customer_can_reserve_in_stock_product_and_stock_is_held(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=headers,
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == "pending"
    assert body["quantity"] == 1
    assert body["product_id"] == str(product.id)

    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == 1
    assert updated.availability.value == "in_stock"
    assert await movement_count(product.id, StockMovementType.reserved) == 1

    public_response = await client.get("/api/v1/products")
    public_product = next(item for item in public_response.json() if item["sku"] == "PHN-001")
    assert public_product["available_qty"] == 7


@pytest.mark.asyncio
async def test_reserving_more_than_available_stock_returns_409(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 100},
        headers=headers,
    )

    assert response.status_code == 409


@pytest.mark.asyncio
async def test_reserving_out_of_stock_product_returns_409(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("LAP-002")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=headers,
    )

    assert response.status_code == 409


@pytest.mark.asyncio
async def test_reserving_nonexistent_product_returns_404(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(uuid.uuid4()), "quantity": 1},
        headers=headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_reservation_quantity_must_be_positive(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 0},
        headers=headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_customer_can_list_and_view_own_reservation(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")
    created = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=headers,
    )
    reservation_id = created.json()["id"]

    list_response = await client.get("/api/v1/reservations/my", headers=headers)
    assert list_response.status_code == 200
    assert [reservation["id"] for reservation in list_response.json()] == [reservation_id]

    view_response = await client.get(f"/api/v1/reservations/{reservation_id}", headers=headers)
    assert view_response.status_code == 200
    assert view_response.json()["id"] == reservation_id


@pytest.mark.asyncio
async def test_customer_cannot_view_another_users_reservation(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    alice_headers = await auth_headers_factory("alice@example.com", "Alice@123!")
    bob_headers = await auth_headers_factory("bob@example.com", "Bob@123!")
    created = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=alice_headers,
    )

    response = await client.get(
        f"/api/v1/reservations/{created.json()['id']}",
        headers=bob_headers,
    )

    assert response.status_code in {403, 404}


@pytest.mark.asyncio
async def test_customer_can_cancel_pending_reservation_and_release_stock(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("ACC-002")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")
    created = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=headers,
    )
    assert (await product_by_sku("ACC-002")).availability.value == "out_of_stock"

    response = await client.patch(
        f"/api/v1/reservations/{created.json()['id']}/cancel",
        headers=headers,
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"
    updated = await product_by_sku("ACC-002")
    assert updated.reserved_qty == 0
    assert updated.availability.value == "low_stock"
    assert await movement_count(product.id, StockMovementType.released) == 1

    public_response = await client.get("/api/v1/products")
    public_product = next(item for item in public_response.json() if item["sku"] == "ACC-002")
    assert public_product["available_qty"] == 1


@pytest.mark.asyncio
async def test_cancelling_already_cancelled_reservation_returns_error(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")
    created = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=headers,
    )
    reservation_id = created.json()["id"]
    first_cancel = await client.patch(f"/api/v1/reservations/{reservation_id}/cancel", headers=headers)
    assert first_cancel.status_code == 200

    second_cancel = await client.patch(f"/api/v1/reservations/{reservation_id}/cancel", headers=headers)

    assert second_cancel.status_code in {409, 422}
