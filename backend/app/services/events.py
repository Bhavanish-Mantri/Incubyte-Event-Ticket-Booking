from datetime import UTC, datetime

from fastapi import HTTPException, status
from sqlalchemy import func, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import Booking, Event
from app.schemas import EventCreate, EventSearchQuery, EventUpdate


def _event_not_found() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail={"detail": "Event not found.", "code": "EVENT_NOT_FOUND"},
    )


def _event_code_conflict() -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_409_CONFLICT,
        detail={
            "detail": "An event with this event code already exists.",
            "code": "EVENT_CODE_ALREADY_EXISTS",
        },
    )


def _raise_if_duplicate_code(
    db: Session,
    error: IntegrityError,
    event_code: str,
    *,
    exclude_event_id: int | None = None,
) -> None:
    query = db.query(Event.id).filter(Event.event_code == event_code)
    if exclude_event_id is not None:
        query = query.filter(Event.id != exclude_event_id)
    if query.first() is not None:
        raise _event_code_conflict() from error
    raise error


def _to_event_values(payload: EventCreate | EventUpdate) -> dict:
    return {
        "event_code": payload.event_code,
        "name": payload.name,
        "venue": payload.venue,
        "category": payload.category,
        "date_time": payload.date_time,
        "ticket_price_paise": payload.ticket_price_paise,
    }


def create_event(db: Session, payload: EventCreate) -> Event:
    event = Event(**_to_event_values(payload), seats_available=payload.seats_available)
    db.add(event)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        _raise_if_duplicate_code(db, error, payload.event_code)
    db.refresh(event)
    return event


def list_events(
    db: Session,
    *,
    page: int,
    page_size: int,
    filters: EventSearchQuery | None = None,
) -> tuple[list[Event], int]:
    query = db.query(Event).filter(Event.date_time > datetime.now(UTC))

    if filters is not None:
        if filters.name:
            query = query.filter(Event.name.ilike(f"%{filters.name}%"))
        if filters.venue:
            query = query.filter(Event.venue.ilike(f"%{filters.venue}%"))
        if filters.category:
            query = query.filter(func.lower(Event.category) == filters.category)
        if filters.from_datetime is not None:
            query = query.filter(Event.date_time >= filters.from_datetime)
        if filters.to_datetime is not None:
            query = query.filter(Event.date_time <= filters.to_datetime)
        if filters.min_price_paise is not None:
            query = query.filter(Event.ticket_price_paise >= filters.min_price_paise)
        if filters.max_price_paise is not None:
            query = query.filter(Event.ticket_price_paise <= filters.max_price_paise)

    total = query.count()
    items = (
        query.order_by(Event.date_time.asc(), Event.id.asc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    return items, total


def get_event(db: Session, event_id: int) -> Event:
    event = db.get(Event, event_id)
    if event is None:
        raise _event_not_found()
    return event


def update_event(db: Session, event_id: int, payload: EventUpdate) -> Event:
    event = get_event(db, event_id)
    for key, value in _to_event_values(payload).items():
        setattr(event, key, value)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        _raise_if_duplicate_code(
            db,
            error,
            payload.event_code,
            exclude_event_id=event_id,
        )
    db.refresh(event)
    return event


def delete_event(db: Session, event_id: int) -> None:
    event = get_event(db, event_id)
    if db.query(Booking.id).filter(Booking.event_id == event_id).first() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "detail": "Events with booking history cannot be deleted.",
                "code": "EVENT_HAS_BOOKINGS",
            },
        )

    db.delete(event)
    try:
        db.commit()
    except IntegrityError as error:
        db.rollback()
        if "FOREIGN KEY constraint failed" in str(error.orig):
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail={
                    "detail": "Events with booking history cannot be deleted.",
                    "code": "EVENT_HAS_BOOKINGS",
                },
            ) from error
        raise


def add_event_seats(db: Session, event_id: int, seats: int) -> Event:
    result = db.execute(
        update(Event)
        .where(Event.id == event_id)
        .values(seats_available=Event.seats_available + seats)
        .execution_options(synchronize_session=False)
    )
    if result.rowcount != 1:
        db.rollback()
        raise _event_not_found()
    db.commit()
    return get_event(db, event_id)
