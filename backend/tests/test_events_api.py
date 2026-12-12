from concurrent.futures import ThreadPoolExecutor
from datetime import UTC, datetime, timedelta
from threading import Barrier

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.cli import create_admin
from app.errors import ApplicationError
from app.models import Booking, Event, User
from app.schemas import EventCreate
from app.services.events import create_event as create_event_service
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


def create_user_token(client: TestClient) -> str:
    registered = client.post(
        "/api/auth/register",
        json={
            "name": "Regular User",
            "email": "user@example.com",
            "password": "StrongPassword123!",
        },
    )
    assert registered.status_code == 201
    response = client.post(
        "/api/auth/login",
        json={"email": "user@example.com", "password": "StrongPassword123!"},
    )
    assert response.status_code == 200
    return response.json()["access_token"]


def auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def event_payload(
    event_code: str = "CONCERT-001",
    *,
    name: str = "Summer Music Night",
    venue: str = "City Arena",
    category: str = "concert",
    date_time: datetime | None = None,
    ticket_price: str = "1500.25",
    seats_available: int = 100,
) -> dict:
    return {
        "event_code": event_code,
        "name": name,
        "venue": venue,
        "category": category,
        "date_time": (date_time or datetime.now(UTC) + timedelta(days=5)).isoformat(),
        "ticket_price": ticket_price,
        "seats_available": seats_available,
    }


def event_update_payload(*args, **kwargs) -> dict:
    payload = event_payload(*args, **kwargs)
    payload.pop("seats_available")
    return payload


def create_event(client: TestClient, token: str, **kwargs) -> dict:
    response = client.post(
        "/api/events",
        json=event_payload(**kwargs),
        headers=auth(token),
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_admin_can_create_event_with_integer_paise_price(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)

    response = client.post(
        "/api/events",
        json=event_payload(ticket_price="1500.25", seats_available=25),
        headers=auth(token),
    )

    assert response.status_code == 201
    assert response.json()["event_code"] == "CONCERT-001"
    assert response.json()["ticket_price"] == "1500.25"
    assert response.json()["seats_available"] == 25
    with session_factory() as session:
        event = session.query(Event).one()
        assert event.ticket_price_paise == 150025


def test_normal_user_cannot_create_update_delete_or_add_seats(auth_client) -> None:
    client, session_factory = auth_client
    user_token = create_user_token(client)
    admin_token = create_admin_token(session_factory)
    existing = create_event(client, admin_token)
    headers = auth(user_token)

    create_response = client.post(
        "/api/events",
        json=event_payload("USER-001"),
        headers=headers,
    )
    update_response = client.put(
        f"/api/events/{existing['id']}",
        json=event_update_payload("CHANGED-001"),
        headers=headers,
    )
    delete_response = client.delete(
        f"/api/events/{existing['id']}",
        headers=headers,
    )
    seats_response = client.post(
        f"/api/events/{existing['id']}/add-seats",
        json={"seats": 5},
        headers=headers,
    )

    assert {create_response.status_code, update_response.status_code,
            delete_response.status_code, seats_response.status_code} == {403}


def test_duplicate_event_code_is_rejected(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    create_event(client, token)

    response = client.post(
        "/api/events",
        json=event_payload("concert-001"),
        headers=auth(token),
    )

    assert response.status_code == 409
    assert response.json()["code"] == "EVENT_CODE_ALREADY_EXISTS"


def test_duplicate_event_code_detection_does_not_depend_on_database_error_text(
    auth_client,
    monkeypatch,
) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    create_event(client, token, event_code="DUPLICATE-001")
    payload = EventCreate(**event_payload("DUPLICATE-001"))

    with session_factory() as session:
        def fail_commit() -> None:
            raise IntegrityError(
                "INSERT INTO events",
                {},
                RuntimeError("constraint violation"),
            )

        monkeypatch.setattr(session, "commit", fail_commit)
        with pytest.raises(ApplicationError) as error:
            create_event_service(session, payload)

    assert error.value.status_code == 409
    assert error.value.code == "EVENT_CODE_ALREADY_EXISTS"


@pytest.mark.parametrize(
    "payload",
    [
        {"ticket_price": "-1.00"},
        {"seats_available": -1},
        {"seats_available": 1.5},
        {"date_time": "2027-01-02T18:00:00"},
        {"ticket_price": "1.001"},
        {"name": "   "},
    ],
)
def test_invalid_event_data_is_rejected(auth_client, payload: dict) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    body = event_payload()
    body.update(payload)

    response = client.post("/api/events", json=body, headers=auth(token))

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
    with session_factory() as session:
        assert session.query(Event).count() == 0


def test_past_event_creation_is_rejected(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)

    response = client.post(
        "/api/events",
        json=event_payload(
            "PAST-CREATE-001",
            date_time=datetime.now(UTC) - timedelta(minutes=1),
        ),
        headers=auth(token),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
    with session_factory() as session:
        assert session.query(Event).count() == 0


def test_event_with_booking_cannot_be_updated_to_a_past_date(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats_available=4)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 1},
        headers=auth(user_token),
    )
    assert booking.status_code == 201

    response = client.put(
        f"/api/events/{event['id']}",
        json=event_update_payload(
            event["event_code"],
            name="No Longer In The Future",
            date_time=datetime.now(UTC) - timedelta(minutes=1),
        ),
        headers=auth(admin_token),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
    with session_factory() as session:
        stored_event = session.get(Event, event["id"])
        assert stored_event.date_time.replace(tzinfo=UTC) > datetime.now(UTC)
        assert stored_event.seats_available == 3


def test_authenticated_user_lists_upcoming_events_and_retrieves_details(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    upcoming = create_event(
        client,
        admin_token,
        event_code="UPCOMING-001",
        date_time=datetime.now(UTC) + timedelta(days=3),
    )
    past = create_event(
        client,
        admin_token,
        event_code="PAST-001",
    )
    with session_factory() as session:
        session.get(Event, past["id"]).date_time = datetime.now(UTC) - timedelta(days=1)
        session.commit()

    listing = client.get("/api/events", headers=auth(user_token))
    detail = client.get(f"/api/events/{upcoming['id']}", headers=auth(user_token))

    assert listing.status_code == 200
    assert listing.json()["total"] == 1
    assert listing.json()["items"][0]["id"] == upcoming["id"]
    assert listing.json()["items"][0]["date_time"].endswith(("Z", "+00:00"))
    assert detail.status_code == 200
    assert detail.json()["event_code"] == "UPCOMING-001"


def test_search_combines_filters_and_paginates(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    match = create_event(
        client,
        admin_token,
        event_code="JAZZ-001",
        name="Evening Jazz",
        venue="North Hall",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price="125.50",
    )
    create_event(
        client,
        admin_token,
        event_code="JAZZ-002",
        name="Evening Jazz",
        venue="South Hall",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price="125.50",
    )
    create_event(
        client,
        admin_token,
        event_code="THEATRE-001",
        name="Evening Jazz Theatre",
        venue="North Hall",
        category="theatre",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price="125.50",
    )

    response = client.get(
        "/api/events/search",
        params={
            "name": "jAzZ",
            "venue": "north",
            "category": "CONCERT",
            "from_datetime": (datetime.now(UTC) + timedelta(days=1)).isoformat(),
            "to_datetime": (datetime.now(UTC) + timedelta(days=3)).isoformat(),
            "min_price": "100.00",
            "max_price": "150.00",
            "page": 1,
            "page_size": 1,
        },
        headers=auth(user_token),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1
    assert response.json()["page"] == 1
    assert response.json()["page_size"] == 1
    assert response.json()["items"][0]["id"] == match["id"]


def test_event_list_pagination_is_stable(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    first = create_event(
        client,
        admin_token,
        event_code="PAGE-001",
        date_time=datetime.now(UTC) + timedelta(days=1),
    )
    second = create_event(
        client,
        admin_token,
        event_code="PAGE-002",
        date_time=datetime.now(UTC) + timedelta(days=2),
    )

    page_one = client.get(
        "/api/events",
        params={"page": 1, "page_size": 1},
        headers=auth(user_token),
    )
    page_two = client.get(
        "/api/events",
        params={"page": 2, "page_size": 1},
        headers=auth(user_token),
    )

    assert page_one.json()["total"] == 2
    assert page_one.json()["items"][0]["id"] == first["id"]
    assert page_two.json()["items"][0]["id"] == second["id"]


@pytest.mark.parametrize(
    "params",
    [
        {
            "from_datetime": (datetime.now(UTC) + timedelta(days=3)).isoformat(),
            "to_datetime": (datetime.now(UTC) + timedelta(days=1)).isoformat(),
        },
        {"min_price": "200.00", "max_price": "100.00"},
        {"from_datetime": "2027-01-02T18:00:00"},
    ],
)
def test_search_rejects_invalid_ranges(auth_client, params: dict) -> None:
    client, session_factory = auth_client
    user_token = create_user_token(client)

    response = client.get("/api/events/search", params=params, headers=auth(user_token))

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"


def test_admin_can_update_event_and_duplicate_code_is_rejected(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    first = create_event(client, token, event_code="EDIT-001")
    second = create_event(client, token, event_code="EDIT-002")
    updated_payload = event_update_payload(
        "EDIT-001-UPDATED",
        name="Updated Event",
        ticket_price="250.00",
    )

    updated = client.put(
        f"/api/events/{first['id']}",
        json=updated_payload,
        headers=auth(token),
    )
    collision = client.put(
        f"/api/events/{second['id']}",
        json=event_update_payload("EDIT-001-UPDATED"),
        headers=auth(token),
    )

    assert updated.status_code == 200
    assert updated.json()["name"] == "Updated Event"
    assert updated.json()["ticket_price"] == "250.00"
    assert collision.status_code == 409
    assert collision.json()["code"] == "EVENT_CODE_ALREADY_EXISTS"


def test_updating_event_details_does_not_restore_booked_seats(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    user_token = create_user_token(client)
    event = create_event(client, admin_token, seats_available=10)
    booking = client.post(
        f"/api/events/{event['id']}/book",
        json={"tickets": 4},
        headers=auth(user_token),
    )
    assert booking.status_code == 201

    updated = client.put(
        f"/api/events/{event['id']}",
        json=event_update_payload(
            event["event_code"],
            name="Renamed Event",
        ),
        headers=auth(admin_token),
    )

    assert updated.status_code == 200
    assert updated.json()["name"] == "Renamed Event"
    assert updated.json()["seats_available"] == 6
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 6


def test_event_update_rejects_seats_available(auth_client) -> None:
    client, session_factory = auth_client
    admin_token = create_admin_token(session_factory)
    event = create_event(client, admin_token, seats_available=10)

    response = client.put(
        f"/api/events/{event['id']}",
        json=event_payload(
            event["event_code"],
            name="Renamed Event",
            seats_available=99,
        ),
        headers=auth(admin_token),
    )

    assert response.status_code == 422
    assert response.json()["code"] == "VALIDATION_ERROR"
    assert response.json()["detail"] == (
        "seats_available: is not allowed in event updates."
    )
    with session_factory() as session:
        stored_event = session.get(Event, event["id"])
        assert stored_event.name == event["name"]
        assert stored_event.seats_available == 10


def test_admin_can_delete_event_without_booking_history(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    event = create_event(client, token)

    response = client.delete(f"/api/events/{event['id']}", headers=auth(token))

    assert response.status_code == 204
    assert client.get(
        f"/api/events/{event['id']}",
        headers=auth(token),
    ).status_code == 404


def test_delete_is_rejected_when_booking_history_exists(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    event = create_event(client, token)
    with session_factory() as session:
        user = User(
            name="Past Booker",
            email="booker@example.com",
            password_hash="already-hashed",
            role="user",
        )
        session.add(user)
        session.flush()
        session.add(
            Booking(
                user_id=user.id,
                event_id=event["id"],
                tickets=1,
                unit_price_paise=150025,
                total_price_paise=150025,
                status="cancelled",
            )
        )
        session.commit()

    response = client.delete(f"/api/events/{event['id']}", headers=auth(token))

    assert response.status_code == 409
    assert response.json()["code"] == "EVENT_HAS_BOOKINGS"


def test_admin_can_add_seats_and_invalid_quantities_are_rejected(auth_client) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    event = create_event(client, token, seats_available=7)

    added = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 5},
        headers=auth(token),
    )
    zero = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": 0},
        headers=auth(token),
    )
    negative = client.post(
        f"/api/events/{event['id']}/add-seats",
        json={"seats": -1},
        headers=auth(token),
    )

    assert added.status_code == 200
    assert added.json()["seats_available"] == 12
    assert zero.status_code == 422
    assert negative.status_code == 422


def test_concurrent_add_seats_requests_preserve_both_increments(auth_client, monkeypatch) -> None:
    client, session_factory = auth_client
    token = create_admin_token(session_factory)
    event = create_event(client, token, seats_available=10)
    read_barrier = Barrier(2)

    from app.services import events as event_service

    original_get_event = event_service.get_event

    def synchronized_get_event(db: Session, event_id: int) -> Event:
        result = original_get_event(db, event_id)
        read_barrier.wait(timeout=10)
        return result

    monkeypatch.setattr(event_service, "get_event", synchronized_get_event)

    def add_seats(seats: int):
        return client.post(
            f"/api/events/{event['id']}/add-seats",
            json={"seats": seats},
            headers=auth(token),
        )

    with ThreadPoolExecutor(max_workers=2) as pool:
        responses = list(pool.map(add_seats, [3, 5]))

    assert [response.status_code for response in responses] == [200, 200]
    with session_factory() as session:
        assert session.get(Event, event["id"]).seats_available == 18


def test_unauthenticated_event_requests_are_rejected(auth_client) -> None:
    client, _ = auth_client

    listing = client.get("/api/events")
    creation = client.post("/api/events", json=event_payload())

    assert listing.status_code == 401
    assert creation.status_code == 401
