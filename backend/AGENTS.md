# Backend-Specific Instructions

This backend uses:
- FastAPI
- Python 3.12
- SQLAlchemy 2.0 async
- Alembic
- PostgreSQL
- Pydantic v2

Database rules:
- Use UUID primary keys for User, Category, Product, StockMovement, Reservation, ProductEnquiry.
- ShopSettings is singleton with integer id=1.
- Store product stock directly on Product:
  - total_stock
  - reserved_qty
  - low_stock_threshold
- Do not create an inventory_items table for v1.
- available_qty is computed as total_stock - reserved_qty.
- Use lowercase enum values in the database.

Do not:
- Use sync SQLAlchemy session.
- Create API routes before models and migrations are stable.
- Expose SQLAlchemy models directly as API response types.
- Implement business logic inside models except simple computed properties.
