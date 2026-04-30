# InvCrate Backend Phase Plan

Backend implementation should follow this order:

## Phase 1 — Foundation and Database Schema

Implement:
- app/core/config.py
- app/db/session.py
- app/db/base.py
- app/db/models.py
- app/main.py
- alembic/env.py

Use:
- FastAPI
- SQLAlchemy 2.0 async
- Alembic
- PostgreSQL
- UUID primary keys

Create models:
- User
- Category
- Product
- StockMovement
- Reservation
- ProductEnquiry
- ShopSettings

Do not create:
- Separate inventory table
- Auth routes
- Product CRUD routes
- Reservation routes
- Enquiry routes
- Service layer
- Seed data

## Phase 2 — Auth

Later only:
- Register
- Login
- JWT creation
- Password hashing
- Role dependency
- Current-user dependency

## Phase 3 — Products/Categories

Later only:
- Product CRUD
- Category CRUD
- Customer-facing product listing

## Phase 4 — Inventory

Later only:
- Stock adjustment
- Stock movement logging
- Low stock logic

## Phase 5 — Reservations

Later only:
- Customer reservation creation
- Prevent over-reservation
- Admin reservation status updates

## Phase 6 — Enquiries and Settings

Later only:
- Product enquiry creation
- Admin enquiry management
- Shop settings

## Phase 7 — Vulnerability Demo

Later only:
- Secure/vulnerable rendering support for ProductEnquiry.message
