import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.db.models import Product, ProductStatus, StockMovement, StockMovementType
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


async def latest_movement(product_id: uuid.UUID) -> StockMovement:
    async with AsyncSessionLocal() as session:
        movement = await session.scalar(
            select(StockMovement)
            .where(StockMovement.product_id == product_id)
            .order_by(StockMovement.created_at.desc(), StockMovement.id.desc())
        )
        assert movement is not None
        return movement


@pytest.mark.asyncio
async def test_stock_movement_authorization(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("LAP-002")
    payload = {
        "product_id": str(product.id),
        "quantity": 1,
        "movement_type": "stock_in",
        "note": "Restock",
    }

    guest = await client.post("/api/v1/admin/stock-movements", json=payload)
    customer = await client.post(
        "/api/v1/admin/stock-movements",
        json=payload,
        headers=await customer_headers(auth_headers_factory),
    )
    admin = await client.post(
        "/api/v1/admin/stock-movements",
        json=payload,
        headers=await admin_headers(auth_headers_factory),
    )

    assert guest.status_code == 401
    assert customer.status_code == 403
    assert admin.status_code == 201, admin.text


@pytest.mark.asyncio
async def test_admin_stock_in_increases_total_stock_and_updates_public_availability(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("LAP-002")

    response = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 10,
            "movement_type": "stock_in",
            "note": "Supplier delivery",
        },
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["product_id"] == str(product.id)
    assert body["product_name"] == "Lenovo IdeaPad 3"
    assert body["movement_type"] == "stock_in"
    assert body["quantity"] == 10
    assert body["actor_email"] == "admin@invcrate.dev"

    updated = await product_by_sku("LAP-002")
    assert updated.total_stock == 10
    assert updated.reserved_qty == 0
    assert updated.availability.value == "in_stock"
    assert await movement_count(product.id, StockMovementType.stock_in) == 1

    public_products = (await client.get("/api/v1/products")).json()
    public_product = next(item for item in public_products if item["sku"] == "LAP-002")
    assert public_product["available_qty"] == 10
    assert public_product["availability"] == "in_stock"


@pytest.mark.asyncio
async def test_admin_stock_out_decreases_total_stock_and_records_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("ACC-001")

    response = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 4,
            "movement_type": "stock_out",
            "note": "Cycle count correction",
        },
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 201, response.text
    updated = await product_by_sku("ACC-001")
    assert updated.total_stock == 6
    assert updated.available_qty == 6
    assert updated.availability.value == "in_stock"

    movement = await latest_movement(product.id)
    assert movement.movement_type == StockMovementType.stock_out
    assert movement.quantity == 4
    assert movement.note == "Cycle count correction"


@pytest.mark.asyncio
async def test_admin_damaged_cannot_reduce_total_below_reserved_quantity(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-002")

    response = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 2,
            "movement_type": "damaged",
            "note": "Damaged in storage",
        },
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 422
    assert response.json()["detail"] == (
        "Cannot reduce total stock below reserved quantity (1 units reserved)"
    )
    unchanged = await product_by_sku("PHN-002")
    assert unchanged.total_stock == 2
    assert unchanged.reserved_qty == 1
    assert await movement_count(product.id, StockMovementType.damaged) == 0


@pytest.mark.asyncio
async def test_admin_stock_out_cannot_create_negative_available_stock(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("ACC-002")

    response = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 2,
            "movement_type": "stock_out",
        },
        headers=await admin_headers(auth_headers_factory),
    )

    assert response.status_code == 422
    unchanged = await product_by_sku("ACC-002")
    assert unchanged.total_stock == 1
    assert unchanged.available_qty == 1


@pytest.mark.asyncio
async def test_adjustment_validation_and_unknown_fields(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await admin_headers(auth_headers_factory)

    valid = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 1,
            "movement_type": "adjustment",
            "note": "Audit note",
        },
        headers=headers,
    )
    invalid_quantity = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 0,
            "movement_type": "adjustment",
        },
        headers=headers,
    )
    unknown_field = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 1,
            "movement_type": "adjustment",
            "unexpected": "nope",
        },
        headers=headers,
    )

    assert valid.status_code == 201, valid.text
    assert valid.json()["movement_type"] == "adjustment"
    assert (await product_by_sku("PHN-001")).total_stock == 8
    assert invalid_quantity.status_code == 422
    assert unknown_field.status_code == 422


@pytest.mark.asyncio
async def test_admin_can_list_inventory_low_stock_and_filter_movement_history(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    phn_001 = await product_by_sku("PHN-001")
    acc_001 = await product_by_sku("ACC-001")

    first = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(phn_001.id),
            "quantity": 1,
            "movement_type": "stock_out",
            "note": "Older movement",
        },
        headers=headers,
    )
    second = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(acc_001.id),
            "quantity": 1,
            "movement_type": "stock_in",
            "note": "Newest movement",
        },
        headers=headers,
    )
    assert first.status_code == 201, first.text
    assert second.status_code == 201, second.text

    inventory = await client.get("/api/v1/admin/inventory", headers=headers)
    low_stock = await client.get("/api/v1/admin/inventory/low-stock", headers=headers)
    all_movements = await client.get("/api/v1/admin/stock-movements", headers=headers)
    product_movements = await client.get(
        "/api/v1/admin/stock-movements",
        params={"product_id": str(phn_001.id)},
        headers=headers,
    )
    stock_in_movements = await client.get(
        "/api/v1/admin/stock-movements",
        params={"movement_type": "stock_in"},
        headers=headers,
    )

    assert inventory.status_code == 200
    assert {"sku", "total_stock", "reserved_qty", "available_qty", "category_name"}.issubset(
        inventory.json()[0]
    )
    assert low_stock.status_code == 200
    assert {item["sku"] for item in low_stock.json()} == {"ACC-002", "PHN-002"}

    assert all_movements.status_code == 200
    assert all_movements.json()[0]["note"] == "Newest movement"
    assert product_movements.status_code == 200
    assert {item["product_id"] for item in product_movements.json()} == {str(phn_001.id)}
    assert stock_in_movements.status_code == 200
    assert {item["movement_type"] for item in stock_in_movements.json()} == {"stock_in"}


@pytest.mark.asyncio
async def test_reservation_movements_remain_compatible_with_inventory_history(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("ACC-002")
    customer = await customer_headers(auth_headers_factory)
    admin = await admin_headers(auth_headers_factory)

    created = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": 1},
        headers=customer,
    )
    assert created.status_code == 201, created.text

    cancelled = await client.patch(
        f"/api/v1/reservations/{created.json()['id']}/cancel",
        headers=customer,
    )
    assert cancelled.status_code == 200, cancelled.text

    movements = await client.get(
        "/api/v1/admin/stock-movements",
        params={"product_id": str(product.id)},
        headers=admin,
    )

    assert movements.status_code == 200
    movement_types = [item["movement_type"] for item in movements.json()]
    assert "reserved" in movement_types
    assert "released" in movement_types
    updated = await product_by_sku("ACC-002")
    assert updated.reserved_qty == 0
    assert updated.available_qty == 1


@pytest.mark.asyncio
async def test_hidden_products_remain_hidden_from_public_catalog_after_stock_change(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    product = await product_by_sku("LAP-001")

    async with AsyncSessionLocal() as session:
        hidden = await session.scalar(select(Product).where(Product.id == product.id))
        assert hidden is not None
        hidden.status = ProductStatus.hidden
        await session.commit()

    stock_in = await client.post(
        "/api/v1/admin/stock-movements",
        json={
            "product_id": str(product.id),
            "quantity": 5,
            "movement_type": "stock_in",
        },
        headers=headers,
    )
    public_products = await client.get("/api/v1/products")

    assert stock_in.status_code == 201, stock_in.text
    assert "LAP-001" not in {item["sku"] for item in public_products.json()}
