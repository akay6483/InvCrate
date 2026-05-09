# InvCrate Agent Instructions

## Project Summary

InvCrate is a secure inventory and reservation web application for a small electronics shop.

The app is inspired by small-business inventory systems such as Zoho Inventory, but simplified for a cybersecurity coursework project.

## Stack

Frontend:
- Next.js 14 App Router
- React 18
- TypeScript
- TailwindCSS
- TanStack Query
- Zod
- Mock UI already exists

Backend:
- FastAPI
- Python 3.12
- SQLAlchemy 2.0 async
- Alembic
- PostgreSQL 16
- Docker Compose for database

## Architecture Decisions

- Use Backend-for-Frontend authentication pattern.
- FastAPI returns JWT tokens as JSON.
- Next.js API routes handle HttpOnly cookie setting.
- Do not let FastAPI directly set browser cookies for auth.
- Use `/api/v1/...` backend route prefix.
- API contracts must be strictly typed.
- FastAPI OpenAPI output will later be used to generate TypeScript API types.

## Core Domain

Entities:
- User
- Category
- Product
- StockMovement
- Reservation
- ProductEnquiry
- ShopSettings

Important product stock rule:
- Product stores `total_stock`, `reserved_qty`, and `low_stock_threshold`.
- Do not create a separate inventory table for v1.
- `available_qty = total_stock - reserved_qty`.

## Security Requirements

The project must demonstrate:
- Authentication
- Role-based access control
- Input validation
- SQL injection prevention through ORM usage
- Stored XSS demo using ProductEnquiry.message
- Secure file upload validation
- Password hashing
- Safe error handling

## Working Rules

- Do not modify frontend files unless explicitly asked.
- Do not change folder structure unless explicitly asked.
- Do not introduce new major libraries without explanation.
- Do not implement future phases early.
- Keep changes small and phase-based.
- After modifying backend Python files, run compile/import checks.
- Never include secrets from `.env` in generated summaries.
