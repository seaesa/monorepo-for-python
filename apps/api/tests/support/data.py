"""The people and payloads tests use, defined once."""

from dataclasses import dataclass
from typing import Any

PASSWORD = "secret123"
NEW_PASSWORD = "brand-new-secret-456"


@dataclass(frozen=True)
class UserData:
    email: str
    full_name: str = "Test User"
    password: str = PASSWORD

    def registration(self) -> dict[str, Any]:
        return {"email": self.email, "fullName": self.full_name, "password": self.password}

    def credentials(self, password: str | None = None) -> dict[str, Any]:
        return {"email": self.email, "password": password or self.password}


def make_user(name: str) -> UserData:
    return UserData(email=f"{name}@example.com", full_name=name.title())


JANE = make_user("jane")
BOB = make_user("bob")
