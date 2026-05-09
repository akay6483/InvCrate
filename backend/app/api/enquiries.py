import uuid

from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin, require_customer
from app.core.security import limiter
from app.db.models import EnquiryStatus, ProductEnquiry, User
from app.db.session import get_db
from app.schemas.enquiry import (
    AdminReplyUpdate,
    EnquiryAdminOut,
    EnquiryCreate,
    EnquiryOut,
    ProductMini,
    UserMini,
)
from app.services.enquiry_service import (
    admin_list_enquiries,
    admin_update_enquiry,
    get_my_enquiries,
    get_my_enquiries_for_product,
    submit_enquiry,
)


router = APIRouter(prefix="/api/v1", tags=["enquiries"])


def _to_customer_out(enquiry: ProductEnquiry) -> EnquiryOut:
    return EnquiryOut(
        id=enquiry.id,
        product=ProductMini(id=enquiry.product.id, name=enquiry.product.name),
        message=enquiry.message,
        status=enquiry.status,
        admin_reply=enquiry.admin_reply,
        replied_at=enquiry.replied_at,
        created_at=enquiry.created_at,
    )


def _to_admin_out(enquiry: ProductEnquiry) -> EnquiryAdminOut:
    return EnquiryAdminOut(
        id=enquiry.id,
        product=ProductMini(id=enquiry.product.id, name=enquiry.product.name),
        user=UserMini(
            id=enquiry.user.id,
            email=enquiry.user.email,
            full_name=enquiry.user.full_name,
        ),
        message=enquiry.message,
        status=enquiry.status,
        admin_reply=enquiry.admin_reply,
        replied_at=enquiry.replied_at,
        created_at=enquiry.created_at,
    )


@router.post(
    "/products/{product_id}/enquiries",
    response_model=EnquiryOut,
    status_code=status.HTTP_201_CREATED,
)
@limiter.limit("10/minute")
async def submit(
    request: Request,
    product_id: uuid.UUID,
    body: EnquiryCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> EnquiryOut:
    enquiry = await submit_enquiry(
        db,
        user_id=current_user.id,
        product_id=product_id,
        message=body.message,
    )
    return _to_customer_out(enquiry)


@router.get("/me/enquiries", response_model=list[EnquiryOut])
async def my_enquiries(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> list[EnquiryOut]:
    enquiries = await get_my_enquiries(db, user_id=current_user.id)
    return [_to_customer_out(enquiry) for enquiry in enquiries]


@router.get("/products/{product_id}/enquiries/mine", response_model=list[EnquiryOut])
async def my_enquiries_for_product(
    product_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_customer),
) -> list[EnquiryOut]:
    enquiries = await get_my_enquiries_for_product(
        db,
        user_id=current_user.id,
        product_id=product_id,
    )
    return [_to_customer_out(enquiry) for enquiry in enquiries]


@router.get("/admin/enquiries", response_model=list[EnquiryAdminOut])
async def admin_list(
    status: EnquiryStatus | None = None,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> list[EnquiryAdminOut]:
    enquiries = await admin_list_enquiries(db, enquiry_status=status)
    return [_to_admin_out(enquiry) for enquiry in enquiries]


@router.patch("/admin/enquiries/{enquiry_id}", response_model=EnquiryAdminOut)
async def admin_update(
    enquiry_id: uuid.UUID,
    body: AdminReplyUpdate,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> EnquiryAdminOut:
    enquiry = await admin_update_enquiry(
        db,
        enquiry_id=enquiry_id,
        admin_reply=body.admin_reply,
        new_status=body.status,
    )
    return _to_admin_out(enquiry)
