import pytest
from httpx import AsyncClient


def by_sku(products: list[dict], sku: str) -> dict:
    return next(product for product in products if product["sku"] == sku)


@pytest.mark.asyncio
async def test_products_returns_seeded_public_active_products(client: AsyncClient) -> None:
    response = await client.get("/api/v1/products")

    assert response.status_code == 200
    products = response.json()
    assert {product["sku"] for product in products} == {
        "ACC-001",
        "ACC-002",
        "LAP-001",
        "LAP-002",
        "PHN-001",
        "PHN-002",
    }

    samsung = by_sku(products, "PHN-001")
    assert {
        "id",
        "sku",
        "name",
        "price",
        "availability",
        "category_name",
        "low_stock_threshold",
        "available_qty",
    }.issubset(samsung)
    assert samsung["available_qty"] == 8
    assert "status" not in samsung

    iphone = by_sku(products, "PHN-002")
    assert iphone["available_qty"] == 1
    assert iphone["availability"] == "low_stock"


@pytest.mark.asyncio
async def test_products_filter_by_out_of_stock(client: AsyncClient) -> None:
    response = await client.get("/api/v1/products", params={"availability": "out_of_stock"})

    assert response.status_code == 200
    products = response.json()
    assert [product["sku"] for product in products] == ["LAP-002"]
    assert products[0]["available_qty"] == 0


@pytest.mark.asyncio
async def test_products_filter_by_search(client: AsyncClient) -> None:
    response = await client.get("/api/v1/products", params={"search": "samsung"})

    assert response.status_code == 200
    assert [product["sku"] for product in response.json()] == ["PHN-001"]


@pytest.mark.asyncio
async def test_products_filter_by_category_slug(client: AsyncClient) -> None:
    response = await client.get("/api/v1/products", params={"category_slug": "laptops"})

    assert response.status_code == 200
    assert {product["sku"] for product in response.json()} == {"LAP-001", "LAP-002"}


@pytest.mark.asyncio
async def test_categories_return_product_counts(client: AsyncClient) -> None:
    response = await client.get("/api/v1/categories")

    assert response.status_code == 200
    counts = {category["slug"]: category["product_count"] for category in response.json()}
    assert counts == {"accessories": 2, "laptops": 2, "smartphones": 2}


@pytest.mark.asyncio
async def test_shop_settings_returns_public_fields(client: AsyncClient) -> None:
    response = await client.get("/api/v1/shop-settings")

    assert response.status_code == 200
    body = response.json()
    assert body["shop_name"] == "InvCrate Electronics"
    assert body["tagline"] == "Your trusted electronics shop"
    assert body["contact_email"] == "shop@invcrate.in"
    assert body["opening_hours"]
    assert body["reservation_expiry_hours"] == 48
