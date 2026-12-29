import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.dependencies import get_current_user
from app.database import get_db
from app.models import User
from app.schemas import MessageResponse, UserResponse, UserUpdateRequest
from app.services.calendar_service import CalendarService
from app.services.family_service import FamilyService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/v1/users", tags=["users"])


@router.get("/me", response_model=UserResponse)
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.patch("/me", response_model=UserResponse)
async def update_me(
    data: UserUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if data.username is not None and data.username != current_user.username:
        existing = await db.scalar(select(User).where(User.username == data.username))
        if existing:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT, detail="Username already taken"
            )
        current_user.username = data.username

    if data.avatar_url is not None:
        current_user.avatar_url = data.avatar_url

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.delete("/me", response_model=MessageResponse)
async def delete_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Delete the current user's account and personal data, keeping shared family content.

    This will:
    - Revoke Google OAuth tokens (if connected)
    - Delete all refresh tokens, push subscriptions, and family memberships (via cascade)
    - Permanently remove the user record

    Rejected with 409 if the user is the only parent or only admin of a family
    with other members.
    """
    # Must run first: a rejected deletion should have no side effects
    await FamilyService(db).ensure_can_delete_account(current_user)

    # Revoke Google tokens before deleting the user (best-effort)
    calendar_service = CalendarService(db)
    await calendar_service.revoke_google_tokens(current_user.id)

    # Delete user — cascades handle refresh_tokens, family_memberships,
    # push_subscriptions, google_oauth, notifications
    await db.delete(current_user)
    await db.commit()

    logger.info("Account deleted: user_id=%s", current_user.id)
    return MessageResponse(message="Account deleted successfully")
