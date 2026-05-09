from fastapi import HTTPException, status
from sqlalchemy import and_, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import Category, Product, ProductStatus
from app.schemas.category import CategoryCreate, CategoryPublic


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


async def admin_list_categories(db: AsyncSession) -> list[CategoryPublic]:
    return await list_public_categories(db)


async def admin_create_category(db: AsyncSession, data: CategoryCreate) -> CategoryPublic:
    duplicate = await db.scalar(
        select(Category.id).where((Category.name == data.name) | (Category.slug == data.slug))
    )
    if duplicate is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category name or slug already exists",
        )

    category = Category(
        name=data.name,
        slug=data.slug,
        description=data.description,
    )
    db.add(category)
    try:
        await db.commit()
    except IntegrityError as exc:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Category name or slug already exists",
        ) from exc
    await db.refresh(category)
    return CategoryPublic(
        id=category.id,
        name=category.name,
        slug=category.slug,
        description=category.description,
        product_count=0,
    )
