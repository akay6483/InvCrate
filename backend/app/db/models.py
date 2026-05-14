import enum
import uuid
from datetime import datetime
from decimal import Decimal

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, Numeric, String, Text
from sqlalchemy import Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from app.db.base import Base


def enum_values(enum_cls: type[enum.Enum]) -> list[str]:
    return [item.value for item in enum_cls]


class UserRole(str, enum.Enum):
    admin = "admin"
    customer = "customer"


class ProductStatus(str, enum.Enum):
    active = "active"
    hidden = "hidden"
    discontinued = "discontinued"


class AvailabilityStatus(str, enum.Enum):
    in_stock = "in_stock"
    low_stock = "low_stock"
    out_of_stock = "out_of_stock"


class ReservationStatus(str, enum.Enum):
    pending = "pending"
    approved = "approved"
    rejected = "rejected"
    cancelled = "cancelled"
    completed = "completed"
    expired = "expired"


class StockMovementType(str, enum.Enum):
    stock_in = "stock_in"
    stock_out = "stock_out"
    reserved = "reserved"
    released = "released"
    adjustment = "adjustment"
    damaged = "damaged"


class EnquiryStatus(str, enum.Enum):
    unread = "unread"
    read = "read"
    replied = "replied"


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class User(TimestampMixin, Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("length(email) >= 5", name="ck_users_email_min_length"),
        CheckConstraint("length(full_name) >= 2", name="ck_users_full_name_min_length"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        SQLEnum(UserRole, values_callable=enum_values, name="user_role"),
        nullable=False,
        default=UserRole.customer,
    )
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)

    reservations: Mapped[list["Reservation"]] = relationship(back_populates="user")
    enquiries: Mapped[list["ProductEnquiry"]] = relationship(back_populates="user")
    stock_movements: Mapped[list["StockMovement"]] = relationship(back_populates="user")


class Category(TimestampMixin, Base):
    __tablename__ = "categories"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    slug: Mapped[str] = mapped_column(String(140), nullable=False, unique=True, index=True)
    description: Mapped[str | None] = mapped_column(Text)

    products: Mapped[list["Product"]] = relationship(back_populates="category")


class Product(TimestampMixin, Base):
    __tablename__ = "products"
    __table_args__ = (
        CheckConstraint("price > 0", name="ck_products_price_positive"),
        CheckConstraint("total_stock >= 0", name="ck_products_total_stock_non_negative"),
        CheckConstraint("reserved_qty >= 0", name="ck_products_reserved_qty_non_negative"),
        CheckConstraint("reserved_qty <= total_stock", name="ck_products_reserved_lte_total"),
        CheckConstraint(
            "low_stock_threshold >= 0",
            name="ck_products_low_stock_threshold_non_negative",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    sku: Mapped[str] = mapped_column(String(80), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    brand: Mapped[str | None] = mapped_column(String(120))
    description: Mapped[str | None] = mapped_column(Text)
    price: Mapped[Decimal] = mapped_column(Numeric(10, 2), nullable=False)
    image_path: Mapped[str | None] = mapped_column(String(500))
    total_stock: Mapped[int] = mapped_column(nullable=False, default=0)
    reserved_qty: Mapped[int] = mapped_column(nullable=False, default=0)
    low_stock_threshold: Mapped[int] = mapped_column(nullable=False, default=5)
    status: Mapped[ProductStatus] = mapped_column(
        SQLEnum(ProductStatus, values_callable=enum_values, name="product_status"),
        nullable=False,
        default=ProductStatus.active,
    )
    availability: Mapped[AvailabilityStatus] = mapped_column(
        SQLEnum(
            AvailabilityStatus,
            values_callable=enum_values,
            name="availability_status",
        ),
        nullable=False,
        default=AvailabilityStatus.out_of_stock,
    )
    category_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("categories.id", ondelete="SET NULL"),
        nullable=True,
    )

    category: Mapped["Category | None"] = relationship(back_populates="products")
    reservations: Mapped[list["Reservation"]] = relationship(back_populates="product")
    enquiries: Mapped[list["ProductEnquiry"]] = relationship(back_populates="product")
    stock_movements: Mapped[list["StockMovement"]] = relationship(back_populates="product")

    @property
    def available_qty(self) -> int:
        return self.total_stock - self.reserved_qty


class Reservation(TimestampMixin, Base):
    __tablename__ = "reservations"
    __table_args__ = (
        CheckConstraint("quantity > 0", name="ck_reservations_quantity_positive"),
        Index("ix_reservations_user_id_product_id", "user_id", "product_id"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(nullable=False)
    status: Mapped[ReservationStatus] = mapped_column(
        SQLEnum(
            ReservationStatus,
            values_callable=enum_values,
            name="reservation_status",
        ),
        nullable=False,
        default=ReservationStatus.pending,
    )
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))

    user: Mapped["User"] = relationship(back_populates="reservations")
    product: Mapped["Product"] = relationship(back_populates="reservations")


class ProductEnquiry(TimestampMixin, Base):
    __tablename__ = "product_enquiries"
    __table_args__ = (
        CheckConstraint("length(message) >= 10", name="ck_product_enquiries_message_min_length"),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    message: Mapped[str] = mapped_column(Text, nullable=False)
    admin_reply: Mapped[str | None] = mapped_column(Text)
    replied_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[EnquiryStatus] = mapped_column(
        SQLEnum(EnquiryStatus, values_callable=enum_values, name="enquiry_status"),
        nullable=False,
        default=EnquiryStatus.unread,
    )

    user: Mapped["User"] = relationship(back_populates="enquiries")
    product: Mapped["Product"] = relationship(back_populates="enquiries")


class StockMovement(TimestampMixin, Base):
    __tablename__ = "stock_movements"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    product_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("products.id", ondelete="CASCADE"),
        nullable=False,
    )
    user_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    movement_type: Mapped[StockMovementType] = mapped_column(
        SQLEnum(
            StockMovementType,
            values_callable=enum_values,
            name="stock_movement_type",
        ),
        nullable=False,
    )
    quantity: Mapped[int] = mapped_column(nullable=False)
    note: Mapped[str | None] = mapped_column(Text)

    product: Mapped["Product"] = relationship(back_populates="stock_movements")
    user: Mapped["User | None"] = relationship(back_populates="stock_movements")


class ShopSettings(TimestampMixin, Base):
    __tablename__ = "shop_settings"
    __table_args__ = (
        CheckConstraint("id = 1", name="ck_shop_settings_singleton"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    shop_name: Mapped[str] = mapped_column(String(255), nullable=False, default="InvCrate")
    tagline: Mapped[str | None] = mapped_column(String(300))
    address: Mapped[str | None] = mapped_column(Text)
    phone: Mapped[str | None] = mapped_column(String(30))
    contact_email: Mapped[str | None] = mapped_column(String(255))
    opening_hours: Mapped[str | None] = mapped_column(String(500))
    maps_url: Mapped[str | None] = mapped_column(String(500))
    about: Mapped[str | None] = mapped_column(Text)
    logo_path: Mapped[str | None] = mapped_column(String(500))
    reservation_expiry_hours: Mapped[int] = mapped_column(nullable=False, default=48)
