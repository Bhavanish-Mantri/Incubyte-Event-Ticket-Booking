from datetime import UTC, datetime
from typing import Literal

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Index, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship, validates
from sqlalchemy.sql import func
from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


def utc_now() -> datetime:
    return datetime.now(UTC)


class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="user")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        server_default=func.now(),
    )

    bookings: Mapped[list["Booking"]] = relationship(
        back_populates="user",
        cascade="none",
    )

    __table_args__ = (
        UniqueConstraint("email", name="uq_users_email"),
        CheckConstraint("role IN ('user', 'admin')", name="ck_users_role"),
        Index("ix_users_email", "email", unique=True),
    )

    @validates("email")
    def normalize_email(self, _key: str, value: str) -> str:
        return value.strip().lower()

    @validates("name")
    def normalize_name(self, _key: str, value: str) -> str:
        return value.strip()


class Event(Base):
    __tablename__ = "events"
    __table_args__ = (
        UniqueConstraint("event_code", name="uq_events_event_code"),
        CheckConstraint("ticket_price_paise >= 0", name="ck_events_ticket_price_paise"),
        CheckConstraint("seats_available >= 0", name="ck_events_seats_available"),
        Index("ix_events_event_code", "event_code", unique=True),
        Index("ix_events_date_time", "date_time"),
        Index("ix_events_category", "category"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    event_code: Mapped[str] = mapped_column(String(50), nullable=False)
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    venue: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(50), nullable=False)
    date_time: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ticket_price_paise: Mapped[int] = mapped_column(nullable=False)
    seats_available: Mapped[int] = mapped_column(nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        server_default=func.now(),
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        onupdate=utc_now,
        server_default=func.now(),
    )

    bookings: Mapped[list["Booking"]] = relationship(
        back_populates="event",
        cascade="none",
    )

    @validates("event_code")
    def normalize_event_code(self, _key: str, value: str) -> str:
        return value.strip().upper()

    @validates("name", "venue", "category")
    def normalize_text(self, key: str, value: str) -> str:
        normalized = value.strip()
        return normalized.lower() if key == "category" else normalized


class Booking(Base):
    __tablename__ = "bookings"
    __table_args__ = (
        CheckConstraint("tickets >= 1", name="ck_bookings_tickets"),
        CheckConstraint("unit_price_paise >= 0", name="ck_bookings_unit_price_paise"),
        CheckConstraint("total_price_paise >= 0", name="ck_bookings_total_price_paise"),
        CheckConstraint(
            "status IN ('confirmed', 'cancelled')",
            name="ck_bookings_status",
        ),
        Index("ix_bookings_user_id", "user_id"),
        Index("ix_bookings_booked_at", "booked_at"),
    )

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="RESTRICT"),
        nullable=False,
    )
    event_id: Mapped[int] = mapped_column(
        ForeignKey("events.id", ondelete="RESTRICT"),
        nullable=False,
    )
    tickets: Mapped[int] = mapped_column(nullable=False)
    unit_price_paise: Mapped[int] = mapped_column(nullable=False)
    total_price_paise: Mapped[int] = mapped_column(nullable=False)
    booked_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        default=utc_now,
        server_default=func.now(),
    )
    status: Mapped[Literal["confirmed", "cancelled"]] = mapped_column(
        String(20),
        nullable=False,
        default="confirmed",
    )

    user: Mapped[User] = relationship(back_populates="bookings")
    event: Mapped[Event] = relationship(back_populates="bookings")

    @property
    def event_name(self) -> str:
        return self.event.name

    @property
    def event_venue(self) -> str:
        return self.event.venue

    @property
    def event_date_time(self) -> datetime:
        return self.event.date_time
