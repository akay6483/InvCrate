import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.middleware import SlowAPIMiddleware
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import (
    admin_dashboard,
    admin_categories,
    admin_products,
    admin_reservations,
    auth,
    categories,
    enquiries,
    inventory,
    products,
    reservations,
    settings as settings_router,
)
from app.core.config import settings
from app.core.security import limiter
from app.db.session import get_db


app = FastAPI(title="InvCrate API")
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)
app.add_middleware(SlowAPIMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(products.router)
app.include_router(categories.router)
app.include_router(settings_router.router)
app.include_router(reservations.router)
app.include_router(enquiries.router)
app.include_router(inventory.router)
app.include_router(admin_dashboard.router)
app.include_router(admin_products.router)
app.include_router(admin_categories.router)
app.include_router(admin_reservations.router)
app.mount("/static/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")


@app.get("/api/v1/health")
async def health(db: AsyncSession = Depends(get_db)) -> dict[str, bool | str]:
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "ok",
        "db_connected": db_ok,
        "environment": settings.ENVIRONMENT,
        "version": "1.0.0",
    }
