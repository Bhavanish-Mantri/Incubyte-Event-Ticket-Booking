from collections.abc import Iterator
from datetime import timedelta

import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.database import get_db
from app.dependencies.auth import require_admin
from app.models import Base, User
from app.utils.security import create_access_token, password_hasher
from app.main import handle_http_exception


@pytest.fixture
def auth_client(tmp_path, monkeypatch) -> Iterator[tuple[TestClient, sessionmaker[Session]]]:
    from app.config import get_settings
    from app.main import app

    monkeypatch.setattr(get_settings(), "jwt_secret_key", "test-secret-key-with-at-least-32-characters")
    engine = create_engine(
        f"sqlite:///{tmp_path / 'auth-tests.sqlite3'}",
        connect_args={"check_same_thread": False, "timeout": 30},
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(dbapi_connection, connection_record) -> None:
        del connection_record
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(engine)
    test_session_factory = sessionmaker(bind=engine, autoflush=False, autocommit=False)

    def override_get_db() -> Iterator[Session]:
        with test_session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    try:
        with TestClient(app) as client:
            yield client, test_session_factory
    finally:
        app.dependency_overrides.pop(get_db, None)
        engine.dispose()


def register(client: TestClient, **overrides) -> dict:
    payload = {
        "name": "  Asha Rao  ",
        "email": "  Asha@Example.com ",
        "password": "StrongPassword123!",
    }
    payload.update(overrides)
    return client.post("/api/auth/register", json=payload)


def test_register_creates_normalized_user_with_hashed_password(auth_client) -> None:
    client, session_factory = auth_client

    response = register(client)

    assert response.status_code == 201
    assert response.json()["name"] == "Asha Rao"
    assert response.json()["email"] == "asha@example.com"
    assert response.json()["role"] == "user"
    assert "password_hash" not in response.json()
    with session_factory() as session:
        user = session.query(User).filter_by(email="asha@example.com").one()
        assert user.password_hash != "StrongPassword123!"
        assert password_hasher.verify("StrongPassword123!", user.password_hash)


def test_register_rejects_duplicate_email_case_insensitively(auth_client) -> None:
    client, _ = auth_client
    assert register(client).status_code == 201

    duplicate = register(
        client,
        name="Another Asha",
        email="ASHA@example.com",
    )

    assert duplicate.status_code == 409
    assert duplicate.json()["code"] == "EMAIL_ALREADY_EXISTS"


def test_register_never_accepts_admin_role(auth_client) -> None:
    client, session_factory = auth_client

    response = register(client, role="admin")

    assert response.status_code == 201
    assert response.json()["role"] == "user"
    with session_factory() as session:
        user = session.query(User).filter_by(email="asha@example.com").one()
        assert user.role == "user"


def test_login_returns_access_token_and_safe_user(auth_client) -> None:
    client, _ = auth_client
    register(client)

    response = client.post(
        "/api/auth/login",
        json={"email": "ASHA@example.com", "password": "StrongPassword123!"},
    )

    assert response.status_code == 200
    assert response.json()["token_type"] == "bearer"
    assert response.json()["expires_in"] > 0
    assert response.json()["user"]["email"] == "asha@example.com"
    assert "password_hash" not in response.json()["user"]


@pytest.mark.parametrize(
    "email,password",
    [
        ("asha@example.com", "incorrect-password"),
        ("unknown@example.com", "StrongPassword123!"),
    ],
)
def test_login_rejects_invalid_credentials(auth_client, email: str, password: str) -> None:
    client, _ = auth_client
    register(client)

    response = client.post(
        "/api/auth/login",
        json={"email": email, "password": password},
    )

    assert response.status_code == 401
    assert response.json()["code"] == "AUTHENTICATION_ERROR"


def test_valid_jwt_authenticates_me_endpoint(auth_client) -> None:
    client, _ = auth_client
    register(client)
    token = client.post(
        "/api/auth/login",
        json={"email": "asha@example.com", "password": "StrongPassword123!"},
    ).json()["access_token"]

    response = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})

    assert response.status_code == 200
    assert response.json()["email"] == "asha@example.com"


def test_invalid_and_expired_jwts_are_rejected(auth_client) -> None:
    client, session_factory = auth_client
    register(client)
    with session_factory() as session:
        user = session.query(User).filter_by(email="asha@example.com").one()
        expired_token = create_access_token(user.id, expires_delta=timedelta(seconds=-1))

    invalid_response = client.get(
        "/api/auth/me",
        headers={"Authorization": "Bearer not-a-valid-token"},
    )
    expired_response = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {expired_token}"},
    )

    assert invalid_response.status_code == 401
    assert expired_response.status_code == 401


def test_unauthenticated_me_endpoint_returns_401(auth_client) -> None:
    client, _ = auth_client

    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.json()["code"] == "AUTHENTICATION_ERROR"


def test_normal_user_is_forbidden_from_admin_dependency(auth_client) -> None:
    client, session_factory = auth_client
    register(client)
    token = client.post(
        "/api/auth/login",
        json={"email": "asha@example.com", "password": "StrongPassword123!"},
    ).json()["access_token"]

    admin_app = FastAPI()
    admin_app.add_exception_handler(401, handle_http_exception)
    admin_app.add_exception_handler(403, handle_http_exception)

    @admin_app.get("/admin-only")
    def admin_only(current_user: User = Depends(require_admin)):
        return {"role": current_user.role}

    def override_db() -> Iterator[Session]:
        with session_factory() as session:
            yield session

    admin_app.dependency_overrides[get_db] = override_db
    with TestClient(admin_app) as admin_client:
        response = admin_client.get(
            "/admin-only",
            headers={"Authorization": f"Bearer {token}"},
        )

    assert response.status_code == 403
    assert response.json()["code"] == "PERMISSION_DENIED"
