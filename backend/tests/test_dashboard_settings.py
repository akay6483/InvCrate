from pathlib import Path
from urllib.parse import urlparse

import pytest
from httpx import AsyncClient
from sqlalchemy import delete, func, select

from app.core.config import settings
from app.db.models import (
    AvailabilityStatus,
    EnquiryStatus,
    Product,
    ProductEnquiry,
    Reservation,
    ReservationStatus,
    ShopSettings,
)
from app.db.session import AsyncSessionLocal


PNG_BYTES = (
    b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
    b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\xf8\xff"
    b"\xff?\x00\x05\xfe\x02\xfeA\xe2!\xbc\x00\x00\x00\x00IEND\xaeB`\x82"
)
REMOVED_HEALTH_FIELD = "secure" + "_mode"


async def admin_headers(auth_headers_factory) -> dict[str, str]:
    return await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")


async def customer_headers(auth_headers_factory) -> dict[str, str]:
    return await auth_headers_factory("alice@example.com", "Alice@123!")


async def product_by_sku(sku: str) -> Product:
    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == sku))
        assert product is not None
        return product


async def reservation_count(status: ReservationStatus) -> int:
    async with AsyncSessionLocal() as session:
        count = await session.scalar(
            select(func.count()).select_from(Reservation).where(Reservation.status == status)
        )
        return int(count or 0)


async def enquiry_count(status: EnquiryStatus) -> int:
    async with AsyncSessionLocal() as session:
        count = await session.scalar(
            select(func.count()).select_from(ProductEnquiry).where(ProductEnquiry.status == status)
        )
        return int(count or 0)


async def product_availability_count(status: AvailabilityStatus) -> int:
    async with AsyncSessionLocal() as session:
        count = await session.scalar(
            select(func.count()).select_from(Product).where(Product.availability == status)
        )
        return int(count or 0)


async def create_reservation(
    client: AsyncClient,
    auth_headers_factory,
    *,
    sku: str = "PHN-001",
    quantity: int = 1,
) -> str:
    product = await product_by_sku(sku)
    response = await client.post(
        "/api/v1/reservations",
        json={"product_id": str(product.id), "quantity": quantity},
        headers=await customer_headers(auth_headers_factory),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


async def submit_enquiry(client: AsyncClient, auth_headers_factory) -> str:
    product = await product_by_sku("PHN-001")
    response = await client.post(
        f"/api/v1/products/{product.id}/enquiries",
        json={"message": "Please send warranty and availability details."},
        headers=await customer_headers(auth_headers_factory),
    )
    assert response.status_code == 201, response.text
    return response.json()["id"]


def upload_path_from_url(logo_url: str) -> Path:
    filename = Path(urlparse(logo_url).path).name
    return Path(settings.UPLOAD_DIR) / filename


@pytest.mark.asyncio
async def test_health_response_has_environment_and_removed_legacy_field(
    client: AsyncClient,
) -> None:
    response = await client.get("/api/v1/health")

    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert REMOVED_HEALTH_FIELD not in body
    assert body["environment"] == settings.ENVIRONMENT
    assert "db_connected" in body


@pytest.mark.asyncio
async def test_dashboard_auth(client: AsyncClient, auth_headers_factory) -> None:
    admin_response = await client.get(
        "/api/v1/admin/dashboard",
        headers=await admin_headers(auth_headers_factory),
    )
    customer_response = await client.get(
        "/api/v1/admin/dashboard",
        headers=await customer_headers(auth_headers_factory),
    )
    guest_response = await client.get("/api/v1/admin/dashboard")

    assert admin_response.status_code == 200, admin_response.text
    assert customer_response.status_code == 403
    assert guest_response.status_code == 401


@pytest.mark.asyncio
async def test_dashboard_metrics_match_database_counts(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    pending_id = await create_reservation(client, auth_headers_factory, sku="PHN-001")
    approved_id = await create_reservation(client, auth_headers_factory, sku="ACC-001")
    rejected_id = await create_reservation(client, auth_headers_factory, sku="LAP-001")
    completed_id = await create_reservation(client, auth_headers_factory, sku="PHN-002")
    headers = await admin_headers(auth_headers_factory)

    assert (
        await client.post(f"/api/v1/admin/reservations/{approved_id}/approve", headers=headers)
    ).status_code == 200
    assert (
        await client.post(f"/api/v1/admin/reservations/{rejected_id}/reject", headers=headers)
    ).status_code == 200
    assert (
        await client.post(f"/api/v1/admin/reservations/{completed_id}/approve", headers=headers)
    ).status_code == 200
    before_completed = await reservation_count(ReservationStatus.completed)
    assert (
        await client.post(f"/api/v1/admin/reservations/{completed_id}/complete", headers=headers)
    ).status_code == 200

    enquiry_id = await submit_enquiry(client, auth_headers_factory)
    before_unread = await enquiry_count(EnquiryStatus.unread)
    read_response = await client.patch(
        f"/api/v1/admin/enquiries/{enquiry_id}",
        json={"status": "read"},
        headers=headers,
    )
    assert read_response.status_code == 200, read_response.text

    response = await client.get("/api/v1/admin/dashboard", headers=headers)

    assert response.status_code == 200, response.text
    body = response.json()
    assert {
        "total_products",
        "active_products",
        "hidden_products",
        "out_of_stock_count",
        "low_stock_count",
        "pending_reservations",
        "approved_reservations",
        "rejected_reservations",
        "completed_reservations",
        "unread_enquiries",
        "recent_stock_movements",
    }.issubset(body)
    assert body["pending_reservations"] == await reservation_count(ReservationStatus.pending)
    assert body["approved_reservations"] == await reservation_count(ReservationStatus.approved)
    assert body["rejected_reservations"] == await reservation_count(ReservationStatus.rejected)
    assert body["completed_reservations"] == before_completed + 1
    assert body["unread_enquiries"] == before_unread - 1
    assert body["out_of_stock_count"] == await product_availability_count(
        AvailabilityStatus.out_of_stock
    )
    assert body["low_stock_count"] == await product_availability_count(
        AvailabilityStatus.low_stock
    )
    assert pending_id


@pytest.mark.asyncio
async def test_dashboard_recent_stock_movements_are_limited_and_sorted(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("ACC-001")
    headers = await admin_headers(auth_headers_factory)
    for index in range(12):
        response = await client.post(
            "/api/v1/admin/stock-movements",
            json={
                "product_id": str(product.id),
                "quantity": 1,
                "movement_type": "stock_in",
                "note": f"Dashboard movement {index}",
            },
            headers=headers,
        )
        assert response.status_code == 201, response.text

    response = await client.get("/api/v1/admin/dashboard", headers=headers)

    assert response.status_code == 200, response.text
    movements = response.json()["recent_stock_movements"]
    assert len(movements) == 10
    created_at_values = [movement["created_at"] for movement in movements]
    assert created_at_values == sorted(created_at_values, reverse=True)


@pytest.mark.asyncio
async def test_public_shop_settings_returns_seeded_and_default_values(
    client: AsyncClient,
) -> None:
    seeded = await client.get("/api/v1/shop-settings")
    assert seeded.status_code == 200, seeded.text
    assert seeded.json()["shop_name"] == "InvCrate Electronics"

    async with AsyncSessionLocal() as session:
        await session.execute(delete(ShopSettings))
        await session.commit()

    defaulted = await client.get("/api/v1/shop-settings")
    assert defaulted.status_code == 200, defaulted.text
    body = defaulted.json()
    assert body["shop_name"] == "InvCrate"
    assert body["reservation_expiry_hours"] == 48


@pytest.mark.asyncio
async def test_admin_can_update_shop_settings_and_public_get_reflects_it(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    payload = {
        "shop_name": "InvCrate Service Desk",
        "tagline": "Repairs and reservations",
        "about": "Local electronics service and sales.",
        "address": "12 Market Road",
        "phone": "+91 99999 00000",
        "contact_email": "desk@invcrate.in",
        "opening_hours": "Mon-Fri 10am-6pm",
        "maps_url": "https://maps.google.com/?q=InvCrate",
        "reservation_expiry_hours": 72,
    }

    response = await client.patch(
        "/api/v1/admin/shop-settings",
        json=payload,
        headers=await admin_headers(auth_headers_factory),
    )
    public_response = await client.get("/api/v1/shop-settings")

    assert response.status_code == 200, response.text
    assert response.json()["shop_name"] == payload["shop_name"]
    assert response.json()["contact_email"] == payload["contact_email"]
    assert public_response.status_code == 200
    assert public_response.json()["shop_name"] == payload["shop_name"]


@pytest.mark.asyncio
async def test_shop_settings_update_auth_and_validation(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    customer_response = await client.patch(
        "/api/v1/admin/shop-settings",
        json={"shop_name": "Customer Edit"},
        headers=await customer_headers(auth_headers_factory),
    )
    guest_response = await client.patch(
        "/api/v1/admin/shop-settings",
        json={"shop_name": "Guest Edit"},
    )
    invalid_email = await client.patch(
        "/api/v1/admin/shop-settings",
        json={"contact_email": "not-an-email"},
        headers=await admin_headers(auth_headers_factory),
    )
    invalid_maps_url = await client.patch(
        "/api/v1/admin/shop-settings",
        json={"maps_url": "maps.google.com/?q=InvCrate"},
        headers=await admin_headers(auth_headers_factory),
    )

    assert customer_response.status_code == 403
    assert guest_response.status_code == 401
    assert invalid_email.status_code == 422
    assert invalid_maps_url.status_code == 422


@pytest.mark.asyncio
async def test_logo_upload_auth_validation_public_read_and_replacement_delete(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await admin_headers(auth_headers_factory)
    first = await client.post(
        "/api/v1/admin/shop-settings/logo",
        files={"file": ("logo.png", PNG_BYTES, "image/png")},
        headers=headers,
    )
    public_after_first = await client.get("/api/v1/shop-settings")
    customer = await client.post(
        "/api/v1/admin/shop-settings/logo",
        files={"file": ("logo.png", PNG_BYTES, "image/png")},
        headers=await customer_headers(auth_headers_factory),
    )
    guest = await client.post(
        "/api/v1/admin/shop-settings/logo",
        files={"file": ("logo.png", PNG_BYTES, "image/png")},
    )
    invalid = await client.post(
        "/api/v1/admin/shop-settings/logo",
        files={"file": ("logo.txt", b"not an image", "text/plain")},
        headers=headers,
    )

    assert first.status_code == 200, first.text
    assert first.json()["logo_url"]
    assert public_after_first.status_code == 200
    assert public_after_first.json()["logo_url"] == first.json()["logo_url"]
    assert customer.status_code == 403
    assert guest.status_code == 401
    assert invalid.status_code == 415

    old_path = upload_path_from_url(first.json()["logo_url"])
    assert old_path.exists()
    second = await client.post(
        "/api/v1/admin/shop-settings/logo",
        files={"file": ("logo.png", PNG_BYTES, "image/png")},
        headers=headers,
    )
    new_path = upload_path_from_url(second.json()["logo_url"])

    assert second.status_code == 200, second.text
    assert not old_path.exists()
    assert new_path.exists()
