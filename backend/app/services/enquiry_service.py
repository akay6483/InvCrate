import uuid
from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import EnquiryStatus, Product, ProductEnquiry, ProductStatus


async def submit_enquiry(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    product_id: uuid.UUID,
    message: str,
) -> ProductEnquiry:
    product = await db.get(Product, product_id)
    if product is None or product.status != ProductStatus.active:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Product not found",
        )

    enquiry = ProductEnquiry(
        user_id=user_id,
        product_id=product_id,
        message=message,
        status=EnquiryStatus.unread,
    )
    db.add(enquiry)
    await db.commit()

    return await _get_enquiry_with_product(db, enquiry.id)


async def get_my_enquiries(db: AsyncSession, *, user_id: uuid.UUID) -> list[ProductEnquiry]:
    result = await db.execute(
        select(ProductEnquiry)
        .options(selectinload(ProductEnquiry.product))
        .where(ProductEnquiry.user_id == user_id)
        .order_by(ProductEnquiry.created_at.desc())
    )
    return list(result.scalars().all())


async def get_my_enquiries_for_product(
    db: AsyncSession,
    *,
    user_id: uuid.UUID,
    product_id: uuid.UUID,
) -> list[ProductEnquiry]:
    result = await db.execute(
        select(ProductEnquiry)
        .options(selectinload(ProductEnquiry.product))
        .where(
            ProductEnquiry.user_id == user_id,
            ProductEnquiry.product_id == product_id,
        )
        .order_by(ProductEnquiry.created_at.desc())
    )
    return list(result.scalars().all())


async def admin_list_enquiries(
    db: AsyncSession,
    *,
    enquiry_status: EnquiryStatus | None = None,
) -> list[ProductEnquiry]:
    query = (
        select(ProductEnquiry)
        .options(selectinload(ProductEnquiry.product), selectinload(ProductEnquiry.user))
        .order_by(ProductEnquiry.created_at.desc())
    )
    if enquiry_status is not None:
        query = query.where(ProductEnquiry.status == enquiry_status)

    result = await db.execute(query)
    return list(result.scalars().all())


async def admin_update_enquiry(
    db: AsyncSession,
    *,
    enquiry_id: uuid.UUID,
    admin_reply: str | None,
    new_status: EnquiryStatus | None,
) -> ProductEnquiry:
    enquiry = await db.get(ProductEnquiry, enquiry_id)
    if enquiry is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Enquiry not found",
        )

    if admin_reply is not None:
        enquiry.admin_reply = admin_reply

    if new_status is not None:
        _validate_status_transition(enquiry.status, new_status)
        enquiry.status = new_status
        if new_status == EnquiryStatus.replied:
            enquiry.replied_at = datetime.now(UTC)

    await db.commit()
    return await _get_enquiry_with_product_and_user(db, enquiry_id)


def _validate_status_transition(current_status: EnquiryStatus, new_status: EnquiryStatus) -> None:
    if new_status == EnquiryStatus.unread:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Cannot set status back to unread",
        )

    status_order = {
        EnquiryStatus.unread: 0,
        EnquiryStatus.read: 1,
        EnquiryStatus.replied: 2,
    }
    if status_order[new_status] < status_order[current_status]:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Cannot move enquiry status backwards",
        )


async def _get_enquiry_with_product(db: AsyncSession, enquiry_id: uuid.UUID) -> ProductEnquiry:
    result = await db.execute(
        select(ProductEnquiry)
        .options(selectinload(ProductEnquiry.product))
        .where(ProductEnquiry.id == enquiry_id)
    )
    return result.scalar_one()


async def _get_enquiry_with_product_and_user(
    db: AsyncSession,
    enquiry_id: uuid.UUID,
) -> ProductEnquiry:
    result = await db.execute(
        select(ProductEnquiry)
        .options(selectinload(ProductEnquiry.product), selectinload(ProductEnquiry.user))
        .where(ProductEnquiry.id == enquiry_id)
    )
    return result.scalar_one()
