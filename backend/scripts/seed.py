import asyncio
import uuid
from decimal import Decimal

import bcrypt
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert

from app.db.models import (
    AvailabilityStatus,
    Category,
    Product,
    ProductStatus,
    ShopSettings,
    User,
    UserRole,
)
from app.db.session import AsyncSessionLocal, engine


def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode("utf-8"), bcrypt.gensalt(rounds=12)).decode("utf-8")


def availability_for(total_stock: int, reserved_qty: int, low_stock_threshold: int) -> AvailabilityStatus:
    available_qty = total_stock - reserved_qty
    if available_qty == 0:
        return AvailabilityStatus.out_of_stock
    if available_qty <= low_stock_threshold:
        return AvailabilityStatus.low_stock
    return AvailabilityStatus.in_stock


async def seed() -> None:
    async with AsyncSessionLocal() as session:
        users = [
            {
                "id": uuid.uuid4(),
                "email": "admin@invcrate.dev",
                "hashed_password": hash_password("Admin@1234"),
                "full_name": "Shop Admin",
                "role": UserRole.admin,
                "is_active": True,
            },
            {
                "id": uuid.uuid4(),
                "email": "alice@example.com",
                "hashed_password": hash_password("Customer@1"),
                "full_name": "Alice Nair",
                "role": UserRole.customer,
                "is_active": True,
            },
            {
                "id": uuid.uuid4(),
                "email": "bob@example.com",
                "hashed_password": hash_password("Customer@1"),
                "full_name": "Bob Menon",
                "role": UserRole.customer,
                "is_active": True,
            },
        ]
        await session.execute(
            insert(User)
            .values(users)
            .on_conflict_do_nothing(index_elements=[User.email])
        )

        categories = [
            {"id": uuid.uuid4(), "name": "Smartphones", "slug": "smartphones"},
            {"id": uuid.uuid4(), "name": "Laptops", "slug": "laptops"},
            {"id": uuid.uuid4(), "name": "Accessories", "slug": "accessories"},
        ]
        await session.execute(
            insert(Category)
            .values(categories)
            .on_conflict_do_nothing(index_elements=[Category.slug])
        )

        category_rows = await session.execute(select(Category.id, Category.slug))
        category_ids = {slug: category_id for category_id, slug in category_rows.all()}

        product_seed = [
            ("PHN-001", "Samsung Galaxy A54", "smartphones", "22000.00", 8, 0, 3),
            ("PHN-002", "iPhone 13", "smartphones", "55000.00", 2, 1, 3),
            ("LAP-001", "HP Pavilion 15", "laptops", "55500.00", 5, 0, 2),
            ("LAP-002", "Lenovo IdeaPad 3", "laptops", "42000.00", 0, 0, 2),
            ("ACC-001", "Sony WH-1000XM4", "accessories", "18900.00", 10, 0, 3),
            ("ACC-002", "Anker 65W GaN Charger", "accessories", "2299.00", 1, 0, 2),
        ]
        products = [
            {
                "id": uuid.uuid4(),
                "sku": sku,
                "name": name,
                "price": Decimal(price),
                "total_stock": total_stock,
                "reserved_qty": reserved_qty,
                "low_stock_threshold": low_stock_threshold,
                "status": ProductStatus.active,
                "availability": availability_for(total_stock, reserved_qty, low_stock_threshold),
                "category_id": category_ids[category_slug],
            }
            for sku, name, category_slug, price, total_stock, reserved_qty, low_stock_threshold
            in product_seed
        ]
        await session.execute(
            insert(Product)
            .values(products)
            .on_conflict_do_nothing(index_elements=[Product.sku])
        )

        await session.merge(
            ShopSettings(
                id=1,
                shop_name="InvCrate Electronics",
                tagline="Your trusted electronics shop",
                address="MG Road, Thiruvananthapuram, Kerala 695001",
                phone="+91 98765 43210",
                contact_email="shop@invcrate.in",
                opening_hours="Mon–Sat 9am–7pm, Sun 11am–4pm",
                maps_url="https://maps.google.com/?q=MG+Road+Thiruvananthapuram",
                about="InvCrate is a trusted electronics retailer in Thiruvananthapuram.",
                reservation_expiry_hours=48,
            )
        )

        await session.commit()


async def main() -> None:
    try:
        await seed()
    finally:
        await engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())
