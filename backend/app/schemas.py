from datetime import UTC, datetime
from decimal import Decimal
from typing import Literal

from pydantic import model_validator
from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictInt,
    computed_field,
    field_validator,
)


def normalize_email(value: str) -> str:
    return value.strip().lower()


def normalize_text(value: str) -> str:
    return value.strip()


def decimal_to_paise(value: Decimal) -> int:
    paise = value * 100
    if paise != paise.to_integral_value():
        raise ValueError("Ticket price must have at most two decimal places")
    return int(paise)


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def trim_name(cls, value: str) -> str:
        value = normalize_text(value)
        if not value:
            raise ValueError("Name is required")
        return value

    @field_validator("email")
    @classmethod
    def trim_email(cls, value: str) -> str:
        return normalize_email(value)


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: str
    role: Literal["user", "admin"]
    created_at: datetime


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def trim_email(cls, value: str) -> str:
        return normalize_email(value)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserResponse


class EventFields(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    date_time: datetime
    ticket_price: Decimal = Field(ge=Decimal("0"))

    @field_validator("date_time")
    @classmethod
    def normalize_date_time(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Date and time must include a timezone")
        value = value.astimezone(UTC)
        if value <= datetime.now(UTC):
            raise ValueError("Event date and time must be in the future")
        return value

    @field_validator("event_code")
    @classmethod
    def normalize_code(cls, value: str) -> str:
        value = normalize_text(value).upper()
        if not value:
            raise ValueError("Event code is required")
        return value

    @field_validator("name", "venue")
    @classmethod
    def normalize_required_text(cls, value: str) -> str:
        value = normalize_text(value)
        if not value:
            raise ValueError("This field is required")
        return value

    @field_validator("category")
    @classmethod
    def normalize_category(cls, value: str) -> str:
        value = normalize_text(value).lower()
        if not value:
            raise ValueError("Category is required")
        return value

    @field_validator("ticket_price")
    @classmethod
    def validate_ticket_price(cls, value: Decimal) -> Decimal:
        decimal_to_paise(value)
        return value

    @property
    def ticket_price_paise(self) -> int:
        return decimal_to_paise(self.ticket_price)


class EventCreate(EventFields):
    seats_available: StrictInt = Field(ge=0)


class EventUpdate(EventFields):
    model_config = ConfigDict(extra="forbid")


class EventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_code: str
    name: str
    venue: str
    category: str
    date_time: datetime
    ticket_price_paise: int = Field(exclude=True)
    seats_available: int

    @field_validator("date_time", mode="before")
    @classmethod
    def ensure_utc_date_time(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    @computed_field
    @property
    def ticket_price(self) -> str:
        return f"{self.ticket_price_paise // 100}.{self.ticket_price_paise % 100:02d}"


class EventListResponse(BaseModel):
    items: list[EventResponse]
    page: int
    page_size: int
    total: int


class EventSearchQuery(BaseModel):
    name: str | None = Field(default=None, max_length=200)
    venue: str | None = Field(default=None, max_length=200)
    category: str | None = Field(default=None, max_length=50)
    from_datetime: datetime | None = None
    to_datetime: datetime | None = None
    min_price: Decimal | None = Field(default=None, ge=Decimal("0"))
    max_price: Decimal | None = Field(default=None, ge=Decimal("0"))
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)

    @field_validator("name", "venue")
    @classmethod
    def normalize_search_text(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None

    @field_validator("category")
    @classmethod
    def normalize_search_category(cls, value: str | None) -> str | None:
        return value.strip().lower() if value is not None else None

    @field_validator("from_datetime", "to_datetime")
    @classmethod
    def normalize_search_datetime(cls, value: datetime | None) -> datetime | None:
        if value is None:
            return None
        if value.tzinfo is None or value.utcoffset() is None:
            raise ValueError("Date and time must include a timezone")
        return value.astimezone(UTC)

    @field_validator("min_price", "max_price")
    @classmethod
    def validate_search_price_precision(cls, value: Decimal | None) -> Decimal | None:
        if value is not None:
            decimal_to_paise(value)
        return value

    @model_validator(mode="after")
    def validate_ranges(self) -> "EventSearchQuery":
        if (
            self.from_datetime is not None
            and self.to_datetime is not None
            and self.from_datetime > self.to_datetime
        ):
            raise ValueError("from_datetime must not be after to_datetime")
        if (
            self.min_price is not None
            and self.max_price is not None
            and self.min_price > self.max_price
        ):
            raise ValueError("min_price must not exceed max_price")
        return self

    @property
    def min_price_paise(self) -> int | None:
        return decimal_to_paise(self.min_price) if self.min_price is not None else None

    @property
    def max_price_paise(self) -> int | None:
        return decimal_to_paise(self.max_price) if self.max_price is not None else None


class AddSeatsRequest(BaseModel):
    seats: StrictInt = Field(ge=1)


class BookingCreate(BaseModel):
    tickets: StrictInt = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    event_name: str
    event_venue: str
    event_date_time: datetime
    tickets: int
    unit_price_paise: int = Field(exclude=True)
    total_price_paise: int = Field(exclude=True)
    booked_at: datetime
    status: Literal["confirmed", "cancelled"]

    @field_validator("event_date_time", "booked_at", mode="before")
    @classmethod
    def ensure_utc_timestamp(cls, value: datetime) -> datetime:
        if value.tzinfo is None or value.utcoffset() is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    @computed_field
    @property
    def unit_price(self) -> str:
        return f"{self.unit_price_paise // 100}.{self.unit_price_paise % 100:02d}"

    @computed_field
    @property
    def total_price(self) -> str:
        return f"{self.total_price_paise // 100}.{self.total_price_paise % 100:02d}"
