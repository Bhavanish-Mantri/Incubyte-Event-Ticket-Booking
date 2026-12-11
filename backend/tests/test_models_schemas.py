from datetime import UTC, datetime, timedelta

import pytest
from pydantic import ValidationError
from sqlalchemy.exc import IntegrityError

from app.cli import create_admin
from app.models import Base, Booking, Event, User
from app.schemas import (
    BookingCreate,
    EventCreate,
    EventUpdate,
    LoginRequest,
    UserCreate,
)


def create_tables(test_session) -> None:
    Base.metadata.create_all(test_session.get_bind())


def test_user_and_unique_normalized_email(test_session) -> None:
    create_tables(test_session)
    test_session.add(User(name="Aarav", email="aarav@example.com", password_hash="hash", role="user"))
    test_session.commit()

    test_session.add(User(name="Duplicate", email="AARAV@EXAMPLE.COM", password_hash="hash", role="user"))
    with pytest.raises(IntegrityError):
        test_session.commit()


def test_event_unique_code_and_non_negative_constraints(test_session) -> None:
    create_tables(test_session)
    starts_at = datetime.now(UTC) + timedelta(days=1)
    first = Event(
        event_code="CONCERT-001",
        name="Concert",
        venue="Venue",
        category="concert",
        date_time=starts_at,
        ticket_price_paise=150000,
        seats_available=10,
    )
    test_session.add(first)
    test_session.commit()

    duplicate = Event(
        event_code="CONCERT-001",
        name="Other",
        venue="Other Venue",
        category="concert",
        date_time=starts_at,
        ticket_price_paise=100,
        seats_available=5,
    )
    test_session.add(duplicate)
    with pytest.raises(IntegrityError):
        test_session.commit()

    test_session.rollback()
    negative = Event(
        event_code="CONCERT-002",
        name="Negative",
        venue="Venue",
        category="concert",
        date_time=starts_at,
        ticket_price_paise=-1,
        seats_available=1,
    )
    test_session.add(negative)
    with pytest.raises(IntegrityError):
        test_session.commit()


def test_booking_relationships_and_constraints(test_session) -> None:
    create_tables(test_session)
    user = User(name="Aarav", email="aarav@example.com", password_hash="hash", role="user")
    event = Event(
        event_code="SPORT-001",
        name="Match",
        venue="Stadium",
        category="sports",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price_paise=50000,
        seats_available=20,
    )
    test_session.add_all([user, event])
    test_session.flush()

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        unit_price_paise=50000,
        total_price_paise=100000,
        status="confirmed",
    )
    test_session.add(booking)
    test_session.commit()

    assert booking in user.bookings
    assert booking in event.bookings
    assert booking.user is user
    assert booking.event is event

    invalid = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=0,
        unit_price_paise=50000,
        total_price_paise=0,
        status="confirmed",
    )
    test_session.add(invalid)
    with pytest.raises(IntegrityError):
        test_session.commit()


def test_booking_status_and_event_seats_constraints(test_session) -> None:
    create_tables(test_session)
    user = User(name="Aarav", email="aarav@example.com", password_hash="hash", role="user")
    event = Event(
        event_code="SEAT-001",
        name="Seats",
        venue="Venue",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price_paise=100,
        seats_available=-1,
    )
    test_session.add_all([user, event])
    with pytest.raises(IntegrityError):
        test_session.commit()

    test_session.rollback()
    event = Event(
        event_code="SEAT-002",
        name="Seats",
        venue="Venue",
        category="concert",
        date_time=datetime.now(UTC) + timedelta(days=2),
        ticket_price_paise=100,
        seats_available=10,
    )
    test_session.add_all([user, event])
    test_session.flush()
    invalid = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        unit_price_paise=100,
        total_price_paise=100,
        status="pending",
    )
    test_session.add(invalid)
    with pytest.raises(IntegrityError):
        test_session.commit()


@pytest.mark.parametrize(
    "schema,payload",
    [
        (UserCreate, {"name": "", "email": "bad-email", "password": "short"}),
        (LoginRequest, {"email": "bad-email", "password": ""}),
        (EventCreate, {
            "event_code": "",
            "name": "",
            "venue": "",
            "category": "",
            "date_time": "not-a-date",
            "ticket_price": "-1.00",
            "seats_available": -1,
        }),
        (EventUpdate, {
            "event_code": "",
            "name": "",
            "venue": "",
            "category": "",
            "date_time": "not-a-date",
            "ticket_price": "-1.00",
            "seats_available": -1,
        }),
        (BookingCreate, {"tickets": 0}),
        (BookingCreate, {"tickets": 1.5}),
    ],
)
def test_schema_rejects_invalid_input(schema, payload) -> None:
    with pytest.raises(ValidationError):
        schema.model_validate(payload)


def test_email_event_code_and_names_are_normalized() -> None:
    user = UserCreate.model_validate(
        {"name": "  Aarav  ", "email": "  Aarav@Example.COM ", "password": "StrongPassword123!"}
    )
    event = EventCreate.model_validate({
        "event_code": "  concert-001 ",
        "name": "  Concert ",
        "venue": "  Arena ",
        "category": "  Concert ",
        "date_time": datetime.now(UTC) + timedelta(days=1),
        "ticket_price": "1500.00",
        "seats_available": 10,
    })

    assert user.name == "Aarav"
    assert user.email == "aarav@example.com"
    assert event.event_code == "CONCERT-001"
    assert event.name == "Concert"
    assert event.venue == "Arena"
    assert event.category == "concert"


def test_decimal_rupees_convert_to_integer_paise() -> None:
    event = EventCreate.model_validate({
        "event_code": "SHOW-001",
        "name": "Show",
        "venue": "Hall",
        "category": "theatre",
        "date_time": datetime.now(UTC) + timedelta(days=1),
        "ticket_price": "1500.25",
        "seats_available": 10,
    })

    assert event.ticket_price_paise == 150025


def test_create_admin_hashes_password_and_promotes(test_session) -> None:
    create_tables(test_session)

    admin = create_admin(test_session, "  Admin@Example.COM ", "SecureAdminPassword!", name="Admin")
    assert admin.role == "admin"
    assert admin.email == "admin@example.com"
    assert admin.password_hash != "SecureAdminPassword!"

    promoted = create_admin(test_session, "admin@example.com", "AnotherSecurePassword!")
    assert promoted.id == admin.id
    assert promoted.role == "admin"
