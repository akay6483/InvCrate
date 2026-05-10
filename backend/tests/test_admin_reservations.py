import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.db.models import Product, StockMovement, StockMovementType
from app.db.session import AsyncSessionLocal


async def admin_headers(auth_headers_factory) -> dict[str, str]:
    return await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")


async def customer_headers(auth_headers_factory) -> dict[str, str]:
    return await auth_headers_factory("alice@example.com", "Alice@123!")


async def product_by_sku(sku: str) -> Product:
    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == sku))
        assert product is not None
        return product


async def movement_count(
    product_id: uuid.UUID,
    movement_type: StockMovementType | None = None,
) -> int:
    async with AsyncSessionLocal() as session:
        stmt = select(func.count()).select_from(StockMovement).where(
            StockMovement.product_id == product_id
        )
        if movement_type is not None:
            stmt = stmt.where(StockMovement.movement_type == movement_type)
        count = await session.scalar(stmt)
        return int(count or 0)


async def latest_movement(product_id: uuid.UUID) -> StockMovement:
    async with AsyncSessionLocal() as session:
        movement = await session.scalar(
            select(StockMovement)
            .where(StockMovement.product_id == product_id)
            .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        )
        assert movement is not None
        return movement


async def create_pending_reservation(
    client: AsyncClient,
    auth_headers_factory,
    sku: str = "PHN-001",
    quantity: int = 1,
) -> tuple[str, Product]:
    product = await product_by_sku(sku)
    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": quantity},
        headers=await customer_headers(auth_headers_factory),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"], product


@pytest.mark.asyncio
async def test_guest_calling_admin_reservation_list_returns_401(client: AsyncClient) -> None:
    response = await client.get("/api/v1/admin/reservations")

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_customer_calling_admin_reservation_list_returns_403(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    response = await client.get(
        "/api/v1/admin/reservations",
        headers=await customer_headers(auth_headers_factory),
    )

    assert response.status_code == 403


@pytest.mark.asyncio
async def test_admin_can_list_reservations(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)

    response = await client.get(
        "/api/v1/admin/reservations",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert any(item["id"] == reservation_id for item in response.json())
    assert {"product", "customer", "product_available_qty"}.issubset(response.json()[0])


@pytest.mark.asyncio
async def test_admin_can_filter_by_pending_status(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    pending_id, _product = await create_pending_reservation(client, auth_headers_factory)
    approved_id, _product = await create_pending_reservation(client, auth_headers_factory, "ACC-001")
    approved = await client.post(
        f"/api/v1/admin/reservations/{approved_id}/approve",
        headers=await admin_headers(auth_headers_factory),
    )
    assert approved.status_code == 200, approved.text

    response = await client.get(
        "/api/v1/admin/reservations",
        params={"status": "pending"},
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert {item["status"] for item in body} == {"pending"}
    assert pending_id in {item["id"] for item in body}


@pytest.mark.asyncio
async def test_admin_approve_pending_keeps_stock_and_creates_no_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory, quantity=2)
    before_product = await product_by_sku("PHN-001")
    before_movement_count = await movement_count(product.id)

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/approve",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "approved"
    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == before_product.reserved_qty
    assert updated.total_stock == before_product.total_stock
    assert await movement_count(product.id) == before_movement_count


@pytest.mark.asyncio
async def test_approving_already_approved_returns_422(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    first = await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)
    second = await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)

    assert first.status_code == 200, first.text
    assert second.status_code == 422


@pytest.mark.asyncio
async def test_approving_completed_returns_422(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)).status_code == 200

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/approve",
        headers=headers,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_reject_pending_releases_stock_and_records_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory, quantity=2)
    before = await product_by_sku("PHN-001")

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/reject",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "rejected"
    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == before.reserved_qty - 2
    assert updated.total_stock == before.total_stock
    assert await movement_count(product.id, StockMovementType.released) == 1


@pytest.mark.asyncio
async def test_reject_approved_returns_422(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/reject", headers=headers)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_cancel_pending_releases_stock_and_records_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory, quantity=2)

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/cancel",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "cancelled"
    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == 0
    assert await movement_count(product.id, StockMovementType.released) == 1


@pytest.mark.asyncio
async def test_cancel_approved_releases_stock_and_records_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/cancel", headers=headers)

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "cancelled"
    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == 0
    assert await movement_count(product.id, StockMovementType.released) == 1


@pytest.mark.asyncio
async def test_cancel_completed_returns_422(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)).status_code == 200

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/cancel", headers=headers)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_cancel_rejected_returns_422(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/reject", headers=headers)).status_code == 200

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/cancel", headers=headers)

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_complete_approved_decrements_reserved_and_total_and_records_stock_out(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory, quantity=2)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200
    before = await product_by_sku("PHN-001")

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "completed"
    updated = await product_by_sku("PHN-001")
    assert updated.reserved_qty == before.reserved_qty - 2
    assert updated.total_stock == before.total_stock - 2
    assert await movement_count(product.id, StockMovementType.stock_out) == 1


@pytest.mark.asyncio
async def test_complete_pending_returns_422(client: AsyncClient, auth_headers_factory) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/complete",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_public_product_available_qty_is_correct_after_completion(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory, quantity=2)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)).status_code == 200

    public_response = await client.get("/api/v1/products")
    public_product = next(item for item in public_response.json() if item["sku"] == "PHN-001")

    assert public_product["available_qty"] == 6


@pytest.mark.asyncio
async def test_public_product_available_qty_increases_after_reject_or_cancel(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    rejected_id, _product = await create_pending_reservation(client, auth_headers_factory, "PHN-001")
    cancelled_id, _product = await create_pending_reservation(client, auth_headers_factory, "ACC-001")
    headers = await admin_headers(auth_headers_factory)

    assert (await client.post(f"/api/v1/admin/reservations/{rejected_id}/reject", headers=headers)).status_code == 200
    assert (await client.post(f"/api/v1/admin/reservations/{cancelled_id}/cancel", headers=headers)).status_code == 200
    public_products = (await client.get("/api/v1/products")).json()
    phn_001 = next(item for item in public_products if item["sku"] == "PHN-001")
    acc_001 = next(item for item in public_products if item["sku"] == "ACC-001")

    assert phn_001["available_qty"] == 8
    assert acc_001["available_qty"] == 10


@pytest.mark.asyncio
async def test_reserved_qty_never_goes_below_zero_after_release_transitions(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory, "ACC-002")

    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == "ACC-002"))
        assert product is not None
        product.reserved_qty = 0
        await session.commit()

    response = await client.post(
        f"/api/v1/admin/reservations/{reservation_id}/cancel",
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert (await product_by_sku("ACC-002")).reserved_qty == 0


@pytest.mark.asyncio
async def test_completion_returns_409_if_product_total_stock_is_less_than_quantity(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory, quantity=2)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200

    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == "PHN-001"))
        assert product is not None
        product.total_stock = 1
        product.reserved_qty = 1
        await session.commit()

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)

    assert response.status_code == 409


@pytest.mark.asyncio
async def test_customer_cancellation_of_pending_still_works(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)

    response = await client.patch(
        f"/api/v1/reservations/{reservation_id}/cancel",
        headers=await customer_headers(auth_headers_factory),
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "cancelled"


@pytest.mark.asyncio
async def test_customer_cancellation_of_approved_returns_422(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, _product = await create_pending_reservation(client, auth_headers_factory)
    assert (
        await client.post(
            f"/api/v1/admin/reservations/{reservation_id}/approve",
            headers=await admin_headers(auth_headers_factory),
        )
    ).status_code == 200

    response = await client.patch(
        f"/api/v1/reservations/{reservation_id}/cancel",
        headers=await customer_headers(auth_headers_factory),
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_released_movements_have_correct_notes_for_reject_and_cancel(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    rejected_id, rejected_product = await create_pending_reservation(client, auth_headers_factory, "PHN-001")
    cancelled_id, cancelled_product = await create_pending_reservation(client, auth_headers_factory, "ACC-001")
    headers = await admin_headers(auth_headers_factory)

    assert (await client.post(f"/api/v1/admin/reservations/{rejected_id}/reject", headers=headers)).status_code == 200
    assert (await client.post(f"/api/v1/admin/reservations/{cancelled_id}/cancel", headers=headers)).status_code == 200

    assert (await latest_movement(rejected_product.id)).note == "Reservation rejected by admin"
    assert (await latest_movement(cancelled_product.id)).note == "Reservation cancelled by admin"


@pytest.mark.asyncio
async def test_complete_creates_stock_out_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    reservation_id, product = await create_pending_reservation(client, auth_headers_factory)
    headers = await admin_headers(auth_headers_factory)
    assert (await client.post(f"/api/v1/admin/reservations/{reservation_id}/approve", headers=headers)).status_code == 200

    response = await client.post(f"/api/v1/admin/reservations/{reservation_id}/complete", headers=headers)

    assert response.status_code == 200, response.text
    assert (await latest_movement(product.id)).movement_type == StockMovementType.stock_out
