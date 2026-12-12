from datetime import UTC, datetime

from fastapi import status
from sqlalchemy import update
from sqlalchemy.orm import Session, joinedload

from app.errors import ApplicationError
from app.models import Booking, Event
from app.schemas import BookingCreate


def _business_error(status_code: int, detail: str, code: str) -> ApplicationError:
    return ApplicationError(
        status_code=status_code,
        detail=detail,
        code=code,
    )


def _begin_write_transaction(db: Session) -> None:
    db.rollback()
    if db.get_bind().dialect.name == "sqlite":
        db.connection().exec_driver_sql("BEGIN IMMEDIATE")


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)


def book_event(
    db: Session,
    event_id: int,
    user_id: int,
    payload: BookingCreate,
) -> Booking:
    _begin_write_transaction(db)
    try:
        event = db.get(Event, event_id)
        if event is None:
            raise _business_error(404, "Event not found.", "EVENT_NOT_FOUND")

        now = datetime.now(UTC)
        if _as_utc(event.date_time) <= now:
            raise _business_error(
                409,
                "The event has already started.",
                "EVENT_ALREADY_STARTED",
            )

        result = db.execute(
            update(Event)
            .where(
                Event.id == event_id,
                Event.seats_available >= payload.tickets,
                Event.date_time > now,
            )
            .values(
                seats_available=Event.seats_available - payload.tickets,
                updated_at=now,
            )
            .execution_options(synchronize_session=False)
        )
        if result.rowcount != 1:
            raise _business_error(
                409,
                "The requested ticket quantity exceeds available seats.",
                "INSUFFICIENT_SEATS",
            )

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=payload.tickets,
            unit_price_paise=event.ticket_price_paise,
            total_price_paise=event.ticket_price_paise * payload.tickets,
            status="confirmed",
        )
        db.add(booking)
        db.flush()
        db.commit()
        db.refresh(booking)
        return booking
    except Exception:
        db.rollback()
        raise


def list_user_bookings(db: Session, user_id: int) -> list[Booking]:
    return (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.user_id == user_id)
        .order_by(Booking.booked_at.desc(), Booking.id.desc())
        .all()
    )


def get_user_booking(db: Session, booking_id: int, user_id: int) -> Booking:
    booking = (
        db.query(Booking)
        .options(joinedload(Booking.event))
        .filter(Booking.id == booking_id)
        .one_or_none()
    )
    if booking is None:
        raise _business_error(404, "Booking not found.", "BOOKING_NOT_FOUND")
    if booking.user_id != user_id:
        raise _business_error(
            403,
            "You do not have permission to access this booking.",
            "PERMISSION_DENIED",
        )
    return booking


def cancel_booking(db: Session, booking_id: int, user_id: int) -> Booking:
    _begin_write_transaction(db)
    try:
        booking = (
            db.query(Booking)
            .options(joinedload(Booking.event))
            .filter(Booking.id == booking_id)
            .one_or_none()
        )
        if booking is None:
            raise _business_error(404, "Booking not found.", "BOOKING_NOT_FOUND")
        if booking.user_id != user_id:
            raise _business_error(
                403,
                "Only the booking owner can cancel this booking.",
                "PERMISSION_DENIED",
            )
        if booking.status != "confirmed":
            raise _business_error(
                409,
                "This booking has already been cancelled.",
                "BOOKING_ALREADY_CANCELLED",
            )
        if _as_utc(booking.event.date_time) <= datetime.now(UTC):
            raise _business_error(
                409,
                "The event has already started.",
                "EVENT_ALREADY_STARTED",
            )

        transition = db.execute(
            update(Booking)
            .where(
                Booking.id == booking_id,
                Booking.user_id == user_id,
                Booking.status == "confirmed",
            )
            .values(status="cancelled")
            .execution_options(synchronize_session=False)
        )
        if transition.rowcount != 1:
            raise _business_error(
                409,
                "This booking has already been cancelled.",
                "BOOKING_ALREADY_CANCELLED",
            )

        restoration = db.execute(
            update(Event)
            .where(Event.id == booking.event_id)
            .values(seats_available=Event.seats_available + booking.tickets)
            .execution_options(synchronize_session=False)
        )
        if restoration.rowcount != 1:
            raise _business_error(404, "Event not found.", "EVENT_NOT_FOUND")

        db.commit()
        db.refresh(booking)
        return booking
    except Exception:
        db.rollback()
        raise
