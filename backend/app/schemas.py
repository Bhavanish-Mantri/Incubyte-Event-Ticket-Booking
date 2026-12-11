from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    EmailStr,
    Field,
    StrictInt,
    computed_field,
    field_serializer,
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


class EventCreate(BaseModel):
    event_code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    venue: str = Field(min_length=1, max_length=200)
    category: str = Field(min_length=1, max_length=50)
    date_time: datetime
    ticket_price: Decimal = Field(ge=Decimal("0"))
    seats_available: int = Field(ge=0)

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


class EventUpdate(EventCreate):
    pass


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

    @computed_field
    @property
    def ticket_price(self) -> str:
        return f"{self.ticket_price_paise // 100}.{self.ticket_price_paise % 100:02d}"


class BookingCreate(BaseModel):
    tickets: StrictInt = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    event_id: int
    event_name: str
    tickets: int
    unit_price_paise: int
    total_price_paise: int
    booked_at: datetime
    status: Literal["confirmed", "cancelled"]

    @field_serializer("unit_price_paise", "total_price_paise")
    def serialize_paise(self, value: int) -> str:
        return f"{value // 100}.{value % 100:02d}"
