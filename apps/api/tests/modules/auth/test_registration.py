"""Registration: who may create an account, and the errors a form shows when they may not."""

from tests.support.actors import Accounts
from tests.support.api import AuthApi, expect
from tests.support.data import JANE


class TestRegister:
    async def test_new_account_can_sign_in_and_read_its_profile(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        response = await auth_api.register(JANE.registration())

        assert response.status_code == 201
        assert {"accessToken", "refreshToken", "expiresIn"} <= response.json().keys()
        actor = await accounts.login(JANE)
        assert expect(await actor.users.me(), 200)["fullName"] == JANE.full_name

    async def test_taken_email_is_a_conflict_on_the_email_field(
        self, auth_api: AuthApi, accounts: Accounts
    ) -> None:
        await accounts.register(JANE)

        response = await auth_api.register(JANE.registration())

        assert response.status_code == 409
        body = response.json()
        assert body["code"] == "email_taken"
        assert body["details"] == [
            {
                "field": "email",
                "code": "email_taken",
                "message": "Email already registered",
                "params": None,
            }
        ]


class TestRegisterValidation:
    async def test_invalid_fields_are_reported_per_field(self, auth_api: AuthApi) -> None:
        response = await auth_api.register({"email": "bad", "password": "x"})

        assert response.status_code == 422
        body = response.json()
        assert body["code"] == "validation_error"
        by_field = {detail["field"]: detail for detail in body["details"]}
        assert by_field.keys() >= {"email", "password", "fullName"}
        assert by_field["fullName"]["code"] == "missing"
        assert by_field["password"]["code"] == "string_too_short"
        assert by_field["password"]["params"] == {"min_length": 8}
