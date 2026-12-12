from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.orm import Session, sessionmaker

from app.cli import create_admin
from app.models import Booking, Event
from app.utils.security import create_access_token


def create_admin_token(session_factory: sessionmaker[Session]) -> str:
    with session_factory() as session:
        admin = create_admin(
            session,
            "admin@example.com",
            "SecureAdminPassword123!",
            name="Admin",
        )
        return create_access_token(admin.id)


def create_user_token(
    client: TestClient,
    email: str = "user@example.com",
) -> str:
    response = client.post(
        "/api/auth/register",
        json={
            "name": "Regular User",
            "email": email,
            "password": "StrongPassword123!",
        },
    )
    assert response.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": "StrongPassword123!"},
    )
    assert login.status_code == 200
    return login.json()["access_token"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def create_event(
    client: TestClient,
    token: str,
    *,
    seats: int = 5,
    date_time: datetime | None = None,
) -> dict:
    response = client.post(
        "/api/events",
        json={
            "event_code": "BOOKING-001",
            "name": "Booking Event",
            "venue": "Main Hall",
            "category": "concert",
            "date_time": (
                date_time or datetime.now(UTC) + timedelta(days=5)
            ).isoformat(),
            "ticket_price": "125.50",
            "seats_available": seats,
        },
        headers=auth(token),
    )
    assert response.status_code == 201, response.text
    return response.json()


def book(
    client: TestClient,
    event_id: int,
    token: str,
    tickets: object = 1,
):
    return client.post(
        f"/api/events/{event_id}/book",
        json={"tickets": tickets},
        headers=auth(token),
    )


def test_booking_decreases_inventory_and_calculates_exact_total(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=5)

    response = book(client, event["id"], user_token, tickets=3)

    assert response.status_code == 201
    assert response.json()["event_id"] == event["id"]
    assert response.json()["event_name"] == "Booking Event"
    assert response.json()["tickets"] == 3
    assert response.json()["unit_price"] == "125.50"
    assert response.json()["total_price"] == "376.50"
    assert response.json()["status"] == "confirmed"
    with session_factory() as session:
        stored_event = session.get(Event, event["id"])
        stored_booking = session.get(Booking, response.json()["id"])
        assert stored_event.seats_available == 2
        assert stored_booking.unit_price_paise == 12550
        assert stored_booking.total_price_paise == 37650


def test_insufficient_seats_rejected_without_inventory_change(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=2)

    response = book(client, event["id"], user_token, tickets=3)

    assert response.status_code == 409
    assert response.json()["code"] == "INSUFFICIENT_SEATS"
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 2
        assert session.query(Booking).count() == 0


def test_nonexistent_event_booking_returns_not_found(auth_client) -> None:
    client, _ = auth_client
    user_token = create_user_token(client)

    response = book(client, 999, user_token)

    assert response.status_code == 404
    assert response.json()["code"] == "EVENT_NOT_FOUND"


def test_invalid_booking_quantities_are_rejected(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=5)

    responses = [
        book(client, event["id"], user_token, tickets=0),
        book(client, event["id"], user_token, tickets=-1),
        book(client, event["id"], user_token, tickets=1.5),
        book(client, event["id"], user_token, tickets=True),
    ]

    assert all(response.status_code == 422 for response in responses)
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 5
        assert session.query(Booking).count() == 0


@pytest.mark.parametrize(
    ("payload", "expected_reason"),
    [
        ({"tickets": 0}, "greater than or equal to 1"),
        ({"tickets": -1}, "greater than or equal to 1"),
        ({}, "required"),
        ({"tickets": 1.5}, "integer"),
    ],
)
def test_invalid_booking_quantity_errors_name_the_field_and_reason(
    auth_client,
    payload: dict,
    expected_reason: str,
) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=5)

    response = client.post(
        f"/api/events/{event['id']}/book",
        json=payload,
        headers=auth(user_token),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
    assert "tickets" in response.json()["detail"].lower()
    assert expected_reason in response.json()["detail"].lower()


def test_excess_booking_quantity_explains_inventory_limit(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=2)

    response = book(client, event["id"], user_token, tickets=3)

    assert response.status_code == 409
    assert response.json()["code"] == "INSUFFICIENT_SEATS"
    assert "requested ticket quantity" in response.json()["detail"].lower()
    assert "available seats" in response.json()["detail"].lower()


def test_past_event_booking_is_rejected_without_inventory_change(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=5)
    with session_factory() as session:
        session.get(Event, event["id"]).date_time = datetime.now(UTC) - timedelta(minutes=1)
        session.commit()

    response = book(client, event["id"], user_token)

    assert response.status_code == 409
    assert response.json()["code"] == "EVENT_ALREADY_STARTED"
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 5


def test_booking_price_snapshot_survives_event_price_change(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=3)
    booking = book(client, event["id"], user_token, tickets=2).json()

    with session_factory() as session:
        stored_event = session.get(Event, event["id"])
        stored_event.ticket_price_paise = 99999
        session.commit()

    history = client.get("/api/bookings/me", headers=auth(user_token))

    assert history.status_code == 200
    assert history.json()[0]["id"] == booking["id"]
    assert history.json()[0]["unit_price"] == "125.50"
    assert history.json()[0]["total_price"] == "251.00"


def test_user_can_list_and_retrieve_only_own_booking(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    first_user_token = create_user_token(client)
    second_user_token = create_user_token(client, "second@example.com")
    event = create_event(client, admin_token, seats=4)
    first_booking = book(client, event["id"], first_user_token).json()
    book(client, event["id"], second_user_token)

    my_bookings = client.get("/api/bookings/me", headers=auth(first_user_token))
    own_detail = client.get(
        f"/api/bookings/{first_booking['id']}",
        headers=auth(first_user_token),
    )
    other_detail = client.get(
        f"/api/bookings/{first_booking['id']}",
        headers=auth(second_user_token),
    )

    assert len(my_bookings.json()) == 1
    assert my_bookings.json()[0]["id"] == first_booking["id"]
    assert own_detail.status_code == 200
    assert own_detail.json()["event_venue"] == "Main Hall"
    assert other_detail.status_code == 403
    assert other_detail.json()["code"] == "PERMISSION_DENIED"


def test_cancellation_restores_seats_once_and_rejects_repeat(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=4)
    booking = book(client, event["id"], user_token, tickets=2).json()

    cancelled = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=auth(user_token),
    )
    repeated = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=auth(user_token),
    )

    assert cancelled.status_code == 200
    assert cancelled.json()["status"] == "cancelled"
    assert repeated.status_code == 409
    assert repeated.json()["code"] == "BOOKING_ALREADY_CANCELLED"
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 4
        assert session.get(Booking, booking["id"]).status == "cancelled"


def test_another_user_or_admin_cannot_cancel_booking(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    owner_token = create_user_token(client)
    other_user_token = create_user_token(client, "other@example.com")
    event = create_event(client, admin_token, seats=3)
    booking = book(client, event["id"], owner_token).json()

    user_attempt = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=auth(other_user_token),
    )
    admin_attempt = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=auth(admin_token),
    )

    assert user_attempt.status_code == 403
    assert admin_attempt.status_code == 403
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 2
        assert session.get(Booking, booking["id"]).status == "confirmed"


def test_cancellation_is_rejected_after_event_starts(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=3)
    booking = book(client, event["id"], user_token).json()
    with session_factory() as session:
        session.get(Event, event["id"]).date_time = datetime.now(UTC) - timedelta(minutes=1)
        session.commit()

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers=auth(user_token),
    )

    assert response.status_code == 409
    assert response.json()["code"] == "EVENT_ALREADY_STARTED"
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 2
        assert session.get(Booking, booking["id"]).status == "confirmed"


def test_booking_insert_failure_rolls_back_inventory(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=3)
    with session_factory() as session:
        session.execute(text(
            "CREATE TRIGGER fail_booking_insert BEFORE INSERT ON bookings "
            "BEGIN SELECT RAISE(ABORT, 'forced booking insert failure'); END"
        ))
        session.commit()

    from app.main import app

    with TestClient(app, raise_server_exceptions=False) as failing_client:
        response = book(failing_client, event["id"], user_token)

    assert response.status_code == 500
    assert response.json()["code"] == "INTERNAL_SERVER_ERROR"
    assert "forced booking insert failure" not in response.text
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 3
        assert session.query(Booking).count() == 0


def test_cancellation_inventory_failure_rolls_back_status_change(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=3)
    booking = book(client, event["id"], user_token, tickets=2).json()
    with session_factory() as session:
        session.execute(text(
            "CREATE TRIGGER fail_inventory_update BEFORE UPDATE OF seats_available ON events "
            "BEGIN SELECT RAISE(ABORT, 'forced inventory update failure'); END"
        ))
        session.commit()

    from app.main import app

    with TestClient(app, raise_server_exceptions=False) as failing_client:
        response = failing_client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=auth(user_token),
        )

    assert response.status_code == 500
    assert response.json()["code"] == "INTERNAL_SERVER_ERROR"
    assert "forced inventory update failure" not in response.text
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 1
        assert session.get(Booking, booking["id"]).status == "confirmed"


def test_concurrent_bookings_cannot_oversell_last_seat(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    first_token = create_user_token(client)
    second_token = create_user_token(client, "second@example.com")
    event = create_event(client, admin_token, seats=1)
    barrier = Barrier(2)

    def request_booking(token: str):
        barrier.wait()
        return book(client, event["id"], token)

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(request_booking, first_token)
        second = pool.submit(request_booking, second_token)
        responses = [first.result(timeout=30), second.result(timeout=30)]

    assert sorted(response.status_code for response in responses) == [201, 409]
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 0
        assert session.query(Booking).count() == 1


def test_concurrent_cancellations_restore_seats_only_once(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats=3)
    booking = book(client, event["id"], user_token, tickets=2).json()
    barrier = Barrier(2)

    def request_cancellation():
        barrier.wait()
        return client.post(
            f"/api/bookings/{booking['id']}/cancel",
            headers=auth(user_token),
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        first = pool.submit(request_cancellation)
        second = pool.submit(request_cancellation)
        responses = [first.result(timeout=30), second.result(timeout=30)]

    assert sorted(response.status_code for response in responses) == [200, 409]
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 3
        assert session.get(Booking, booking["id"]).status == "cancelled"


def test_unauthenticated_booking_and_booking_history_are_rejected(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    event = create_event(client, admin_token, seats=1)

    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
    )
    history = client.get("/api/bookings/me")

    assert booking.status_code == 401
    assert history.status_code == 401
