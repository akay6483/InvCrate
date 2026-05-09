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

## InvCrate source-of-truth order

When implementing tasks, follow sources in this order:

1. The current issue file in `docs/issues/`
2. Existing backend code and Alembic migration state
3. Current API/schema decisions confirmed in recent commits
4. `docs/ai/` only if it does not conflict with the current issue

If any older briefing conflicts with the current issue file, treat the older briefing as stale.

Do not implement legacy quote/vulnerability-demo routes unless the active issue explicitly requires them.

Do not touch frontend files unless the issue explicitly says so.
Do not create or run Alembic migrations unless the issue explicitly says so.
Do not commit `.codex`, `.gemini`, local agent files, logs, or generated scratch files.