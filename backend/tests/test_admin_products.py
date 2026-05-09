import base64
import os
import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import func, select

from app.core.config import settings
from app.db.models import Product, StockMovement, StockMovementType
from app.db.session import AsyncSessionLocal


JPEG_1X1 = base64.b64decode(
    "/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////"
    "2wBDAf//////////////////////////////////////////////////////////////////////////////////////wAARCAABAAEDASIAAhEBAxEB/8QAFQABAQ"
    "AAAAAAAAAAAAAAAAAAAAX/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIQAxAAAAH/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAEFAqf/"
    "xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAEDAQE/ASP/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oACAECAQE/ASP/xAAUEAEAAAAAAAAAAAAAAAAAAAAA"
    "/9oACAEBAAY/Al//xAAUEAEAAAAAAAAAAAAAAAAAAAAA/9oACAEBAAE/IV//2gAMAwEAAgADAAAAEP/EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQ"
    "MBAT8QH//EABQRAQAAAAAAAAAAAAAAAAAAABD/2gAIAQIBAT8QH//EABQQAQAAAAAAAAAAAAAAAAAAABD/2gAIAQEAAT8QH//Z"
)


async def product_by_sku(sku: str) -> Product:
    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == sku))
        assert product is not None
        return product


async def stock_in_count(product_id: uuid.UUID) -> int:
    async with AsyncSessionLocal() as session:
        count = await session.scalar(
            select(func.count())
            .select_from(StockMovement)
            .where(
                StockMovement.product_id == product_id,
                StockMovement.movement_type == StockMovementType.stock_in,
            )
        )
        return int(count or 0)


async def admin_headers(auth_headers_factory) -> dict[str, str]:
    return await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")


def product_payload(**overrides) -> dict:
    payload = {
        "sku": f"ADM-{uuid.uuid4().hex[:8].upper()}",
        "name": "Admin Test Product",
        "brand": "InvCrate",
        "description": "Created from admin product tests",
        "price": "199.99",
        "total_stock": 5,
        "low_stock_threshold": 2,
    }
    payload.update(overrides)
    return payload


@pytest.mark.asyncio
async def test_admin_creates_product_with_initial_stock_and_stock_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    response = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-STOCK-5", total_stock=5),
        headers=headers,
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["sku"] == "ADM-STOCK-5"
    assert body["total_stock"] == 5
    assert body["reserved_qty"] == 0
    assert body["available_qty"] == 5
    assert await stock_in_count(uuid.UUID(body["id"])) == 1


@pytest.mark.asyncio
async def test_admin_creates_product_with_zero_stock_without_stock_movement(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    response = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-STOCK-0", total_stock=0),
        headers=headers,
    )

    assert response.status_code == 201, response.text
    assert await stock_in_count(uuid.UUID(response.json()["id"])) == 0


@pytest.mark.asyncio
async def test_admin_product_create_rejects_duplicate_sku_invalid_sku_and_zero_price(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    created = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-DUP-1"),
        headers=headers,
    )
    assert created.status_code == 201, created.text

    duplicate = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-DUP-1"),
        headers=headers,
    )
    lowercase_sku = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="adm-lower"),
        headers=headers,
    )
    zero_price = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-ZERO-PRICE", price="0"),
        headers=headers,
    )

    assert duplicate.status_code == 409
    assert lowercase_sku.status_code == 422
    assert zero_price.status_code == 422


@pytest.mark.asyncio
async def test_admin_product_and_category_authorization(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    customer_headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    customer_product = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-AUTH-1"),
        headers=customer_headers,
    )
    guest_product = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-AUTH-2"),
    )
    customer_category = await client.post(
        "/api/v1/admin/categories",
        json={"name": "Admin Category", "slug": "admin-category"},
        headers=customer_headers,
    )

    assert customer_product.status_code == 403
    assert guest_product.status_code == 401
    assert customer_category.status_code == 403


@pytest.mark.asyncio
async def test_admin_updates_product_without_allowing_total_stock_patch(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    create = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-PATCH-1", total_stock=3, low_stock_threshold=1),
        headers=headers,
    )
    product_id = create.json()["id"]

    renamed = await client.patch(
        f"/api/v1/admin/products/{product_id}",
        json={"name": "Renamed Product"},
        headers=headers,
    )
    threshold = await client.patch(
        f"/api/v1/admin/products/{product_id}",
        json={"low_stock_threshold": 5},
        headers=headers,
    )
    total_stock_patch = await client.patch(
        f"/api/v1/admin/products/{product_id}",
        json={"total_stock": 99},
        headers=headers,
    )

    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["name"] == "Renamed Product"
    assert renamed.json()["total_stock"] == 3
    assert threshold.status_code == 200, threshold.text
    assert threshold.json()["availability"] == "low_stock"
    assert total_stock_patch.status_code == 422
    assert (await product_by_sku("ADM-PATCH-1")).total_stock == 3


@pytest.mark.asyncio
async def test_admin_soft_hide_visibility_and_active_reservation_conflict(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    admin = await admin_headers(auth_headers_factory)
    customer = await auth_headers_factory("alice@example.com", "Alice@123!")
    no_reservation = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-HIDE-OK"),
        headers=admin,
    )
    with_reservation = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-HIDE-BLOCK", total_stock=2),
        headers=admin,
    )

    reserve = await client.post(
        "/api/v1/reservations",
        json={"product_id": with_reservation.json()["id"], "quantity": 1},
        headers=customer,
    )
    assert reserve.status_code == 201, reserve.text

    blocked = await client.delete(
        f"/api/v1/admin/products/{with_reservation.json()['id']}",
        headers=admin,
    )
    hidden = await client.delete(
        f"/api/v1/admin/products/{no_reservation.json()['id']}",
        headers=admin,
    )
    public_products = await client.get("/api/v1/products")
    admin_products = await client.get("/api/v1/admin/products", headers=admin)

    assert blocked.status_code == 409
    assert hidden.status_code == 200, hidden.text
    assert hidden.json()["status"] == "hidden"
    assert "ADM-HIDE-OK" not in {product["sku"] for product in public_products.json()}
    assert "ADM-HIDE-OK" in {product["sku"] for product in admin_products.json()}


@pytest.mark.asyncio
async def test_image_upload_validation_and_replacement(
    client: AsyncClient,
    auth_headers_factory,
    monkeypatch,
    tmp_path,
) -> None:
    monkeypatch.setattr(settings, "UPLOAD_DIR", str(tmp_path))
    headers = await admin_headers(auth_headers_factory)
    create = await client.post(
        "/api/v1/admin/products",
        json=product_payload(sku="ADM-IMAGE-1"),
        headers=headers,
    )
    product_id = create.json()["id"]

    valid = await client.post(
        f"/api/v1/admin/products/{product_id}/image",
        files={"file": ("photo.jpg", JPEG_1X1, "application/octet-stream")},
        headers=headers,
    )
    assert valid.status_code == 200, valid.text
    first_filename = os.path.basename(valid.json()["image_url"])
    assert (tmp_path / first_filename).is_file()

    renamed_exe = await client.post(
        f"/api/v1/admin/products/{product_id}/image",
        files={"file": ("malware.jpg", b"MZ fake executable", "image/jpeg")},
        headers=headers,
    )
    oversized = await client.post(
        f"/api/v1/admin/products/{product_id}/image",
        files={"file": ("large.jpg", b"0" * (2 * 1024 * 1024 + 1), "image/jpeg")},
        headers=headers,
    )
    missing = await client.post(
        f"/api/v1/admin/products/{uuid.uuid4()}/image",
        files={"file": ("photo.jpg", JPEG_1X1, "image/jpeg")},
        headers=headers,
    )
    replacement = await client.post(
        f"/api/v1/admin/products/{product_id}/image",
        files={"file": ("photo.jpg", JPEG_1X1, "image/jpeg")},
        headers=headers,
    )
    second_filename = os.path.basename(replacement.json()["image_url"])

    assert renamed_exe.status_code == 415
    assert oversized.status_code == 413
    assert missing.status_code == 404
    assert replacement.status_code == 200, replacement.text
    assert not (tmp_path / first_filename).exists()
    assert (tmp_path / second_filename).is_file()


@pytest.mark.asyncio
async def test_admin_categories_create_duplicate_slug_and_list(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)

    created = await client.post(
        "/api/v1/admin/categories",
        json={"name": "Gaming Gear", "slug": "gaming-gear", "description": "Gaming products"},
        headers=headers,
    )
    duplicate = await client.post(
        "/api/v1/admin/categories",
        json={"name": "Gaming Gear 2", "slug": "gaming-gear"},
        headers=headers,
    )
    listed = await client.get("/api/v1/admin/categories", headers=headers)

    assert created.status_code == 201, created.text
    assert duplicate.status_code == 409
    assert listed.status_code == 200
    assert "gaming-gear" in {category["slug"] for category in listed.json()}
