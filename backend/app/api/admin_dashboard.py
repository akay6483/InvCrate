from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.deps import require_admin
from app.db.models import User
from app.db.session import get_db
from app.schemas.dashboard import DashboardMetrics
from app.services.dashboard_service import get_dashboard_metrics


router = APIRouter(prefix="/api/v1/admin", tags=["admin-dashboard"])


@router.get("/dashboard", response_model=DashboardMetrics)
async def dashboard(
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> DashboardMetrics:
    return DashboardMetrics(**await get_dashboard_metrics(db))
