"""Access is granted by permission: members cannot list users, admins can."""

from dishka import AsyncContainer

from app.modules.users.service import UserService
from app.shared.permissions import ROLE_PERMISSIONS, Permission, Role
from tests.support.actors import Actor
from tests.support.api import expect


async def _grant(container: AsyncContainer, email: str, role: Role) -> None:
    async with container() as request:
        users = await request.get(UserService)
        user = await users.get_by_email(email)
        assert user is not None
        await users.set_role(user, role)


class TestPermissions:
    async def test_members_have_no_admin_permissions(self, jane: Actor) -> None:
        me = expect(await jane.users.me(), 200)
        assert me["role"] == "member"
        assert me["permissions"] == []

        response = await jane.users.list()

        assert response.status_code == 403
        assert response.json()["code"] == "forbidden"

    async def test_admins_can_list_users(self, jane: Actor, container: AsyncContainer) -> None:
        await _grant(container, jane.user.email, Role.ADMIN)
        assert "users:read" in expect(await jane.users.me(), 200)["permissions"]

        response = await jane.users.list()

        assert response.status_code == 200
        assert [user["email"] for user in response.json()["items"]] == [jane.user.email]


def test_every_role_is_mapped_and_every_permission_is_granted() -> None:
    """A role missing from the map has no permissions by accident; a permission granted to nobody
    guards an endpoint no one can call."""
    assert set(ROLE_PERMISSIONS) == set(Role), "Map every Role in ROLE_PERMISSIONS"
    granted = frozenset().union(*ROLE_PERMISSIONS.values())
    assert granted == set(Permission), f"Grant to some role: {set(Permission) - granted}"
