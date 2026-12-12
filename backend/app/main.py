from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.config import get_settings
from app.database import engine
from app.errors import ApplicationError
from app.models import Base
from app.routers.auth import router as auth_router
from app.routers.bookings import router as bookings_router
from app.routers.events import router as events_router


settings = get_settings()

app = FastAPI(
    title="Incubyte Event Ticket Booking API",
    version="0.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.frontend_origin],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

Base.metadata.create_all(bind=engine)
app.include_router(auth_router, prefix="/api")
app.include_router(events_router, prefix="/api")
app.include_router(bookings_router, prefix="/api")


@app.exception_handler(HTTPException)
async def handle_http_exception(_request: Request, exc: HTTPException) -> JSONResponse:
    if isinstance(exc.detail, dict):
        content = exc.detail
    else:
        error_codes = {
            401: "AUTHENTICATION_ERROR",
            403: "PERMISSION_DENIED",
            404: "NOT_FOUND",
            409: "CONFLICT",
        }
        content = {
            "detail": exc.detail,
            "code": error_codes.get(exc.status_code, "HTTP_ERROR"),
        }
    return JSONResponse(
        status_code=exc.status_code,
        content=content,
        headers=exc.headers,
    )


@app.exception_handler(ApplicationError)
async def handle_application_error(
    _request: Request,
    exc: ApplicationError,
) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.detail, "code": exc.code},
        headers=exc.headers,
    )


@app.exception_handler(RequestValidationError)
async def handle_validation_exception(
    _request: Request,
    exc: RequestValidationError,
) -> JSONResponse:
    details = []
    for error in exc.errors():
        location = error.get("loc", ())
        field = ".".join(
            str(part)
            for part in location
            if part not in {"body", "query", "path", "header", "cookie"}
        ) or "request"
        error_type = error.get("type")
        context = error.get("ctx") or {}

        if error_type == "missing":
            reason = "is required."
        elif error_type == "greater_than_equal":
            reason = f"must be greater than or equal to {context.get('ge')}."
        elif error_type == "greater_than":
            reason = f"must be greater than {context.get('gt')}."
        elif error_type == "less_than_equal":
            reason = f"must be less than or equal to {context.get('le')}."
        elif error_type == "less_than":
            reason = f"must be less than {context.get('lt')}."
        elif error_type in {"int_type", "int_parsing"}:
            reason = "must be an integer."
        elif error_type == "value_error":
            reason = error.get("msg", "is invalid.").removeprefix("Value error, ")
        elif error_type in {"datetime_type", "datetime_parsing"}:
            reason = "must be a valid date and time."
        elif error_type == "decimal_parsing":
            reason = "must be a valid decimal number."
        elif error_type == "extra_forbidden":
            reason = "is not allowed in event updates."
        else:
            reason = "is invalid."
        details.append(f"{field}: {reason}")

    return JSONResponse(
        status_code=422,
        content={
            "detail": "; ".join(details) or "Request validation failed.",
            "code": "VALIDATION_ERROR",
        },
    )


@app.exception_handler(Exception)
async def handle_unexpected_exception(
    _request: Request,
    _exc: Exception,
) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "detail": "An unexpected server error occurred.",
            "code": "INTERNAL_SERVER_ERROR",
        },
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
