from sqlalchemy import and_, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Category, Product, ProductStatus
from app.schemas.category import CategoryPublic


async def list_public_categories(db: AsyncSession) -> list[CategoryPublic]:
    stmt = (
        select(
            Category.id,
            Category.name,
            Category.slug,
            Category.description,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(
            Product,
            and_(
                Product.category_id == Category.id,
                Product.status == ProductStatus.active,
            ),
        )
        .group_by(Category.id, Category.name, Category.slug, Category.description)
        .order_by(Category.name)
    )
    rows = await db.execute(stmt)
    return [
        CategoryPublic(
            id=row.id,
            name=row.name,
            slug=row.slug,
            description=row.description,
            product_count=row.product_count,
        )
        for row in rows.all()
    ]
