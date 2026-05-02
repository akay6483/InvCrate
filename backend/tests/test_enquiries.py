import uuid

import pytest
from httpx import AsyncClient
from sqlalchemy import select

from app.db.models import EnquiryStatus, Product, ProductEnquiry, ProductStatus
from app.db.session import AsyncSessionLocal


pytestmark = pytest.mark.usefixtures("reset_seed")


async def product_by_sku(sku: str) -> Product:
    async with AsyncSessionLocal() as session:
        product = await session.scalar(select(Product).where(Product.sku == sku))
        assert product is not None
        return product


async def set_product_status(product_id: uuid.UUID, product_status: ProductStatus) -> None:
    async with AsyncSessionLocal() as session:
        product = await session.get(Product, product_id)
        assert product is not None
        product.status = product_status
        await session.commit()


async def stored_enquiry(enquiry_id: str) -> ProductEnquiry:
    async with AsyncSessionLocal() as session:
        enquiry = await session.get(ProductEnquiry, uuid.UUID(enquiry_id))
        assert enquiry is not None
        return enquiry


async def submit_enquiry(
    client: AsyncClient,
    auth_headers_factory,
    *,
    email: str = "alice@example.com",
    password: str = "Alice@123!",
    sku: str = "PHN-001",
    message: str = "Does this product include a warranty?",
):
    product = await product_by_sku(sku)
    headers = await auth_headers_factory(email, password)
    response = await client.post(
        f"/api/v1/products/{product.id}/enquiries",
        json={"message": message},
        headers=headers,
    )
    return response, product


@pytest.mark.asyncio
async def test_customer_can_submit_enquiry_and_message_is_stored_exactly(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    message = "Does this product include a warranty?"

    response, product = await submit_enquiry(
        client,
        auth_headers_factory,
        message=message,
    )

    assert response.status_code == 201, response.text
    body = response.json()
    assert body["status"] == EnquiryStatus.unread.value
    assert body["message"] == message
    assert body["product"]["id"] == str(product.id)

    enquiry = await stored_enquiry(body["id"])
    assert enquiry.message == message
    assert enquiry.status == EnquiryStatus.unread


@pytest.mark.asyncio
async def test_customer_can_submit_script_text_and_it_is_returned_as_plain_json_string(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    message = "<script>alert(1)</script>"

    response, _ = await submit_enquiry(
        client,
        auth_headers_factory,
        message=message,
    )

    assert response.status_code == 201, response.text
    assert response.json()["message"] == message
    assert (await stored_enquiry(response.json()["id"])).message == message


@pytest.mark.asyncio
async def test_enquiry_message_must_be_at_least_ten_characters(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    response, _ = await submit_enquiry(
        client,
        auth_headers_factory,
        message="too short",
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_enquiry_message_cannot_exceed_two_thousand_characters(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    response, _ = await submit_enquiry(
        client,
        auth_headers_factory,
        message="x" * 2001,
    )

    assert response.status_code == 422


@pytest.mark.asyncio
async def test_guest_cannot_submit_enquiry(client: AsyncClient) -> None:
    product = await product_by_sku("PHN-001")

    response = await client.post(
        f"/api/v1/products/{product.id}/enquiries",
        json={"message": "Does this product include a warranty?"},
    )

    assert response.status_code == 401


@pytest.mark.asyncio
async def test_submitting_enquiry_for_nonexistent_product_returns_404(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        f"/api/v1/products/{uuid.uuid4()}/enquiries",
        json={"message": "Does this product include a warranty?"},
        headers=headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
@pytest.mark.parametrize("product_status", [ProductStatus.hidden, ProductStatus.discontinued])
async def test_submitting_enquiry_for_inactive_product_returns_404(
    client: AsyncClient,
    auth_headers_factory,
    product_status: ProductStatus,
) -> None:
    product = await product_by_sku("PHN-001")
    await set_product_status(product.id, product_status)
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.post(
        f"/api/v1/products/{product.id}/enquiries",
        json={"message": "Does this product include a warranty?"},
        headers=headers,
    )

    assert response.status_code == 404


@pytest.mark.asyncio
async def test_me_enquiries_returns_only_current_users_enquiries(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    alice_response, _ = await submit_enquiry(
        client,
        auth_headers_factory,
        email="alice@example.com",
        password="Alice@123!",
        sku="PHN-001",
        message="Alice wants warranty details.",
    )
    await submit_enquiry(
        client,
        auth_headers_factory,
        email="bob@example.com",
        password="Bob@123!",
        sku="PHN-002",
        message="Bob wants battery details.",
    )
    alice_headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.get("/api/v1/me/enquiries", headers=alice_headers)

    assert response.status_code == 200
    body = response.json()
    assert [item["id"] for item in body] == [alice_response.json()["id"]]
    assert all(item["message"] != "Bob wants battery details." for item in body)


@pytest.mark.asyncio
async def test_my_enquiries_for_product_filters_by_current_user_and_product(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    phn_response, phn_product = await submit_enquiry(
        client,
        auth_headers_factory,
        sku="PHN-001",
        message="Alice wants warranty details.",
    )
    await submit_enquiry(
        client,
        auth_headers_factory,
        sku="ACC-001",
        message="Alice wants cable details.",
    )
    await submit_enquiry(
        client,
        auth_headers_factory,
        email="bob@example.com",
        password="Bob@123!",
        sku="PHN-001",
        message="Bob wants battery details.",
    )
    alice_headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.get(
        f"/api/v1/products/{phn_product.id}/enquiries/mine",
        headers=alice_headers,
    )

    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [phn_response.json()["id"]]


@pytest.mark.asyncio
async def test_customer_cannot_list_admin_enquiries(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    response = await client.get("/api/v1/admin/enquiries", headers=headers)

    assert response.status_code == 403


@pytest.mark.asyncio
async def test_admin_can_list_all_enquiries_with_user_email(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    await submit_enquiry(
        client,
        auth_headers_factory,
        email="alice@example.com",
        password="Alice@123!",
        message="Alice wants warranty details.",
    )
    await submit_enquiry(
        client,
        auth_headers_factory,
        email="bob@example.com",
        password="Bob@123!",
        message="Bob wants battery details.",
    )
    admin_headers = await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")

    response = await client.get("/api/v1/admin/enquiries", headers=admin_headers)

    assert response.status_code == 200
    body = response.json()
    assert len(body) == 2
    assert {item["user"]["email"] for item in body} == {"alice@example.com", "bob@example.com"}


@pytest.mark.asyncio
async def test_admin_can_filter_enquiries_by_status(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    created, _ = await submit_enquiry(client, auth_headers_factory)
    admin_headers = await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")
    update_response = await client.patch(
        f"/api/v1/admin/enquiries/{created.json()['id']}",
        json={"status": "read"},
        headers=admin_headers,
    )
    assert update_response.status_code == 200
    await submit_enquiry(
        client,
        auth_headers_factory,
        sku="PHN-002",
        message="Is this phone available in black?",
    )

    response = await client.get(
        "/api/v1/admin/enquiries?status=unread",
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["status"] == EnquiryStatus.unread.value


@pytest.mark.asyncio
async def test_admin_can_reply_and_replied_at_is_set(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    created, _ = await submit_enquiry(client, auth_headers_factory)
    admin_headers = await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")

    response = await client.patch(
        f"/api/v1/admin/enquiries/{created.json()['id']}",
        json={"admin_reply": "Yes, it includes one year of warranty.", "status": "replied"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    body = response.json()
    assert body["admin_reply"] == "Yes, it includes one year of warranty."
    assert body["status"] == EnquiryStatus.replied.value
    assert body["replied_at"] is not None


@pytest.mark.asyncio
async def test_admin_cannot_set_status_back_to_unread(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    created, _ = await submit_enquiry(client, auth_headers_factory)
    admin_headers = await auth_headers_factory("admin@invcrate.dev", "Admin@1234!")

    response = await client.patch(
        f"/api/v1/admin/enquiries/{created.json()['id']}",
        json={"status": "unread"},
        headers=admin_headers,
    )

    assert response.status_code == 422
    assert response.json()["detail"] == "Cannot set status back to unread"


@pytest.mark.asyncio
async def test_customer_enquiry_submission_is_rate_limited(
    client: AsyncClient,
    auth_headers_factory,
) -> None:
    product = await product_by_sku("PHN-001")
    headers = await auth_headers_factory("alice@example.com", "Alice@123!")

    responses = []
    for index in range(11):
        responses.append(
            await client.post(
                f"/api/v1/products/{product.id}/enquiries",
                json={"message": f"Rate limit test message {index}"},
                headers=headers,
            )
        )

    assert [response.status_code for response in responses[:10]] == [201] * 10
    assert responses[10].status_code == 429
