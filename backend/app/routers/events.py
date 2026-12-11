from typing import Annotated

from fastapi import APIRouter, Depends, Path, Query, Response, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.models import Event, User
from app.schemas import (
    AddSeatsRequest,
    EventCreate,
    EventListResponse,
    EventResponse,
    EventSearchQuery,
    EventUpdate,
)
from app.services.events import (
    add_event_seats,
    create_event,
    delete_event,
    get_event,
    list_events,
    update_event,
)


router = APIRouter(prefix="/events", tags=["events"])
EventId = Annotated[int, Path(ge=1)]


def _paginated_events(db: Session, page: int, page_size: int) -> EventListResponse:
    items, total = list_events(db, page=page, page_size=page_size)
    return EventListResponse(items=items, page=page, page_size=page_size, total=total)


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
)
def create(
    payload: EventCreate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    return create_event(db, payload)


@router.get("/search", response_model=EventListResponse)
def search(
    filters: Annotated[EventSearchQuery, Query()],
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> EventListResponse:
    items, total = list_events(
        db,
        page=filters.page,
        page_size=filters.page_size,
        filters=filters,
    )
    return EventListResponse(
        items=items,
        page=filters.page,
        page_size=filters.page_size,
        total=total,
    )


@router.get("", response_model=EventListResponse)
def browse(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> EventListResponse:
    return _paginated_events(db, page, page_size)


@router.get("/{event_id}", response_model=EventResponse)
def retrieve(
    event_id: EventId,
    db: Session = Depends(get_db),
    _user: User = Depends(get_current_user),
) -> Event:
    return get_event(db, event_id)


@router.put("/{event_id}", response_model=EventResponse)
def update(
    event_id: EventId,
    payload: EventUpdate,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    return update_event(db, event_id, payload)


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove(
    event_id: EventId,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Response:
    delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{event_id}/add-seats", response_model=EventResponse)
def add_seats(
    event_id: EventId,
    payload: AddSeatsRequest,
    db: Session = Depends(get_db),
    _admin: User = Depends(require_admin),
) -> Event:
    return add_event_seats(db, event_id, payload.seats)
