from typing import Annotated

from fastapi import APIRouter, Depends, Path, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models import Booking, User
from app.schemas import BookingCreate, BookingResponse
from app.services.bookings import (
    book_event,
    cancel_booking,
    get_user_booking,
    list_user_bookings,
)


router = APIRouter(tags=["bookings"])
EventId = Annotated[int, Path(ge=1)]
BookingId = Annotated[int, Path(ge=1)]


@router.post(
    "/events/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_booking(
    event_id: EventId,
    payload: BookingCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    return book_event(db, event_id, current_user.id, payload)


@router.get("/bookings/me", response_model=list[BookingResponse])
def my_bookings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> list[Booking]:
    return list_user_bookings(db, current_user.id)


@router.get("/bookings/{booking_id}", response_model=BookingResponse)
def booking_detail(
    booking_id: BookingId,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    return get_user_booking(db, booking_id, current_user.id)


@router.post(
    "/bookings/{booking_id}/cancel",
    response_model=BookingResponse,
)
def cancel(
    booking_id: BookingId,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Booking:
    return cancel_booking(db, booking_id, current_user.id)
