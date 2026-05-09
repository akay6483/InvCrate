from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import create_access_token, create_refresh_token, hash_password, verify_password
from app.db.models import User, UserRole
from app.schemas.user import TokenResponse, UserCreate, UserLogin


async def get_user_by_email(db: AsyncSession, email: str) -> User | None:
    result = await db.execute(select(User).where(User.email == email))
    return result.scalar_one_or_none()


async def register_user(db: AsyncSession, user_in: UserCreate) -> User | None:
    existing_user = await get_user_by_email(db, str(user_in.email))
    if existing_user is not None:
        return None

    user = User(
        email=str(user_in.email),
        full_name=user_in.full_name,
        hashed_password=hash_password(user_in.password),
        role=UserRole.customer,
        is_active=True,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


async def authenticate_user(db: AsyncSession, credentials: UserLogin) -> User | None:
    user = await get_user_by_email(db, str(credentials.email))
    if user is None:
        return None
    if not verify_password(credentials.password, user.hashed_password):
        return None
    return user


def build_token_response(user: User) -> TokenResponse:
    role = user.role.value
    subject = str(user.id)
    return TokenResponse(
        access_token=create_access_token(subject=subject, role=role),
        refresh_token=create_refresh_token(subject=subject, role=role),
        role=role,
    )
