from datetime import UTC, datetime, timedelta
from unittest.mock import AsyncMock, patch

import httpx
import pytest
from cryptography.fernet import Fernet
from httpx import AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.core.security import create_access_token, hash_password
from app.models import (
    Family,
    FamilyList,
    FamilyMember,
    FamilyRole,
    FamilySchedule,
    GoogleOAuthCredential,
    ItemAttachment,
    ItemStatus,
    ListItem,
    Notification,
    PushSubscription,
    RefreshToken,
    ScheduleEvent,
    SharedCalendar,
    User,
    UserListPosition,
)
from app.services.calendar_service import GOOGLE_REVOKE_URI


@pytest.fixture
async def other_user(db: AsyncSession) -> User:
    user = User(
        email="other@example.com",
        username="otheruser",
        password_hash=hash_password("password123"),
    )
    db.add(user)
    await db.commit()
    return user


@pytest.fixture
async def family(db: AsyncSession, test_user: User, other_user: User) -> Family:
    """A family with two parents: test_user (who gets deleted) and other_user."""
    family = Family(name="Test Family")
    db.add(family)
    await db.flush()
    db.add_all(
        FamilyMember(family_id=family.id, user_id=user.id, role=FamilyRole.PARENT)
        for user in (test_user, other_user)
    )
    await db.commit()
    return family


async def _connect_google(db: AsyncSession, user: User, family: Family) -> None:
    fernet = Fernet(settings.FERNET_KEY.encode())
    db.add_all(
        [
            GoogleOAuthCredential(
                user_id=user.id,
                encrypted_access_token=fernet.encrypt(b"access").decode(),
                encrypted_refresh_token=fernet.encrypt(b"refresh").decode(),
                token_expiry=datetime.now(UTC) + timedelta(hours=1),
                scope="calendar.readonly",
            ),
            SharedCalendar(
                family_id=family.id,
                user_id=user.id,
                google_calendar_id="primary",
                calendar_name="Personal",
            ),
        ]
    )
    await db.commit()


async def _count(db: AsyncSession, model, user: User) -> int:
    return await db.scalar(
        select(func.count()).select_from(model).where(model.user_id == user.id)
    )


@pytest.fixture
def google_post():
    """Stub the outgoing Google HTTP call and expose the mocked post()."""
    with patch("app.services.calendar_service.httpx.AsyncClient") as mock_cls:
        instance = mock_cls.return_value
        instance.__aenter__ = AsyncMock(return_value=instance)
        instance.__aexit__ = AsyncMock(return_value=False)
        instance.post = AsyncMock(return_value=httpx.Response(200))
        yield instance.post


async def test_delete_requires_auth(client: AsyncClient):
    res = await client.delete("/v1/users/me")
    assert res.status_code == 403


async def test_delete_removes_user_and_invalidates_token(
    client: AsyncClient, db, test_user, other_user, auth_headers, google_post
):
    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200

    remaining = (await db.scalars(select(User.id))).all()
    assert remaining == [other_user.id]
    res = await client.get("/v1/users/me", headers=auth_headers)
    assert res.status_code == 401
    google_post.assert_not_called()  # Google was never connected


async def test_delete_preserves_shared_family_content(
    client: AsyncClient, db, test_user, other_user, auth_headers, family
):
    family_list = FamilyList(family_id=family.id, name="Groceries", created_by=test_user.id)
    db.add(family_list)
    await db.flush()
    item = ListItem(
        list_id=family_list.id,
        content="Milk",
        status=ItemStatus.DONE,
        assigned_to=test_user.id,
        completed_by=test_user.id,
    )
    db.add(item)
    await db.flush()
    attachment = ItemAttachment(
        item_id=item.id,
        storage_key="photos/milk.jpg",
        filename="milk.jpg",
        mime_type="image/jpeg",
        file_size_bytes=100,
        uploaded_by=test_user.id,
    )
    schedule = FamilySchedule(family_id=family.id, name="Soccer", created_by=test_user.id)
    db.add_all([attachment, schedule])
    await db.flush()
    event = ScheduleEvent(
        schedule_id=schedule.id,
        title="Practice",
        start_at=datetime.now(UTC),
        assigned_to=test_user.id,
        completed_by=test_user.id,
    )
    db.add(event)
    await db.commit()

    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200

    for obj in (family_list, item, attachment, schedule, event):
        await db.refresh(obj)  # raises if the row is gone
    assert family_list.created_by is None
    assert item.assigned_to is None
    assert item.completed_by is None
    assert attachment.uploaded_by is None
    assert schedule.created_by is None
    assert event.assigned_to is None
    assert event.completed_by is None

    # The API must still serve the ownerless content to the rest of the family
    token, _ = create_access_token(other_user.id)
    res = await client.get(
        f"/v1/families/{family.id}/lists", headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    assert [(fl["name"], fl["created_by"]) for fl in res.json()] == [("Groceries", None)]
    res = await client.get(
        f"/v1/families/{family.id}/schedules", headers={"Authorization": f"Bearer {token}"}
    )
    assert res.status_code == 200
    assert [(s["name"], s["created_by"]) for s in res.json()] == [("Soccer", None)]


async def test_delete_removes_only_own_personal_data(
    client: AsyncClient, db, test_user, other_user, auth_headers, family, google_post
):
    family_list = FamilyList(family_id=family.id, name="Chores", created_by=other_user.id)
    db.add(family_list)
    await db.flush()
    for user in (test_user, other_user):
        db.add_all(
            [
                RefreshToken(
                    user_id=user.id,
                    token_hash=f"hash-{user.username}",
                    expires_at=datetime.now(UTC) + timedelta(days=1),
                ),
                PushSubscription(
                    user_id=user.id,
                    endpoint=f"https://push.example.com/{user.username}",
                    p256dh="key",
                    auth="auth",
                ),
                Notification(
                    user_id=user.id,
                    family_id=family.id,
                    type="item_assigned",
                    title="Title",
                    body="Body",
                ),
                UserListPosition(user_id=user.id, list_id=family_list.id, position=0),
            ]
        )
        await _connect_google(db, user, family)

    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200

    for model in (
        FamilyMember,
        RefreshToken,
        PushSubscription,
        Notification,
        UserListPosition,
        GoogleOAuthCredential,
        SharedCalendar,
    ):
        assert await _count(db, model, test_user) == 0, model.__name__
        assert await _count(db, model, other_user) == 1, model.__name__


async def test_delete_revokes_google_token(
    client: AsyncClient, db, test_user, auth_headers, family, google_post
):
    await _connect_google(db, test_user, family)

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 200
    google_post.assert_awaited_once()
    assert google_post.await_args.args == (GOOGLE_REVOKE_URI,)
    assert google_post.await_args.kwargs["params"] == {"token": "refresh"}


async def test_delete_succeeds_when_google_is_unreachable(
    client: AsyncClient, db, test_user, auth_headers, family, google_post
):
    await _connect_google(db, test_user, family)
    google_post.side_effect = httpx.ConnectError("unreachable")

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 200
    assert await db.scalar(select(User.id).where(User.id == test_user.id)) is None
    assert await _count(db, GoogleOAuthCredential, test_user) == 0


async def _set_role(db: AsyncSession, user: User, role: FamilyRole) -> None:
    member = await db.scalar(select(FamilyMember).where(FamilyMember.user_id == user.id))
    member.role = role
    await db.commit()


async def test_delete_blocked_for_only_parent(
    client: AsyncClient, db, test_user, other_user, auth_headers, family, google_post
):
    await _set_role(db, other_user, FamilyRole.CHILD)
    await _connect_google(db, test_user, family)

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 409
    assert "Test Family" in res.json()["detail"]
    # Nothing was touched: account, membership and Google connection are intact
    google_post.assert_not_called()
    for model in (FamilyMember, GoogleOAuthCredential, SharedCalendar):
        assert await _count(db, model, test_user) == 1, model.__name__
    res = await client.get("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200

    # Promoting another member unblocks it
    await _set_role(db, other_user, FamilyRole.PARENT)
    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200


async def test_delete_blocked_when_only_one_of_several_families_lacks_a_parent(
    client: AsyncClient, db, test_user, other_user, auth_headers, family
):
    second = Family(name="Second Family")
    db.add(second)
    await db.flush()
    db.add_all(
        [
            FamilyMember(family_id=second.id, user_id=test_user.id, role=FamilyRole.PARENT),
            FamilyMember(family_id=second.id, user_id=other_user.id, role=FamilyRole.CHILD),
        ]
    )
    await db.commit()

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 409
    assert "Second Family" in res.json()["detail"]
    assert "Test Family" not in res.json()["detail"]


async def test_child_can_delete_account(
    client: AsyncClient, db, test_user, auth_headers, family
):
    await _set_role(db, test_user, FamilyRole.CHILD)
    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200


async def test_sole_member_can_delete_account(
    client: AsyncClient, db, test_user, auth_headers
):
    family = Family(name="Just Me")
    db.add(family)
    await db.flush()
    db.add(
        FamilyMember(
            family_id=family.id, user_id=test_user.id, role=FamilyRole.PARENT, is_admin=True
        )
    )
    await db.commit()

    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200


async def test_delete_blocked_for_last_admin(
    client: AsyncClient, db, test_user, other_user, auth_headers, family, google_post
):
    """Another parent isn't enough: only admins can manage the family."""
    member = await db.scalar(select(FamilyMember).where(FamilyMember.user_id == test_user.id))
    member.is_admin = True
    await db.commit()
    await _connect_google(db, test_user, family)

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 409
    assert "only admin in: Test Family" in res.json()["detail"]
    assert "only parent" not in res.json()["detail"]
    google_post.assert_not_called()

    # Granting admin the way the members page does unblocks it
    res = await client.patch(
        f"/v1/families/{family.id}/members/{other_user.id}",
        json={"role": "parent", "is_admin": True},
        headers=auth_headers,
    )
    assert res.status_code == 200
    res = await client.delete("/v1/users/me", headers=auth_headers)
    assert res.status_code == 200


async def test_delete_reports_both_only_parent_and_only_admin(
    client: AsyncClient, db, test_user, other_user, auth_headers, family
):
    member = await db.scalar(select(FamilyMember).where(FamilyMember.user_id == test_user.id))
    member.is_admin = True
    await _set_role(db, other_user, FamilyRole.CHILD)

    res = await client.delete("/v1/users/me", headers=auth_headers)

    assert res.status_code == 409
    assert "only parent in: Test Family" in res.json()["detail"]
    assert "only admin in: Test Family" in res.json()["detail"]
