# System Architecture
## Event Ticket Booking System

## 1. Architecture style
Use a simple layered monolithic architecture:
- React SPA frontend
- FastAPI REST backend
- SQLAlchemy persistence layer
- SQLite relational database

Do not introduce microservices, message brokers, Redis, Docker, or complex infrastructure for this assessment.

## 2. High-level component diagram

```mermaid
flowchart LR
    Browser[User Browser]
    UI[React + Vite + Tailwind SPA]
    API[FastAPI REST API]
    Auth[Authentication & RBAC]
    Services[Business Services]
    ORM[SQLAlchemy ORM]
    DB[(SQLite Database)]

    Browser --> UI
    UI -->|HTTPS / JSON / JWT| API
    API --> Auth
    API --> Services
    Services --> ORM
    ORM --> DB
```

## 3. Backend layers
- `routers/`: HTTP endpoints, dependency injection, status codes.
- `schemas/`: Pydantic request and response models.
- `services/`: business rules and transactional workflows.
- `models/`: SQLAlchemy database models.
- `dependencies/`: current-user and admin authorization dependencies.
- `utils/`: JWT, password hashing, time helpers and common utilities.
- `database.py`: engine, session factory, database initialization.
- `main.py`: FastAPI app, router registration, CORS and health endpoint.

Keep business rules out of route handlers. Routes should validate/translate HTTP requests and call service functions.

## 4. Frontend layers
- `pages/`: Login, Register, Events, My Bookings, Admin Events.
- `components/`: Navbar, EventCard, SearchFilters, BookingDialog, form controls, status badges, loading/error/empty states.
- `services/`: typed API client and endpoint functions.
- `context/` or equivalent: authenticated user/token state.
- `hooks/`: reusable UI logic.
- `types/`: shared TypeScript interfaces for API data.

Use a single API client that attaches the JWT access token to protected requests. Handle 401 responses by clearing invalid authentication and returning the user to login. Do not store secrets in frontend environment variables.

## 5. Main workflows

### Registration and login
```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant API as FastAPI
    participant DB as SQLite
    User->>UI: Submit credentials
    UI->>API: POST /api/auth/register or /login
    API->>DB: Find/create user
    API->>API: Hash/verify password; issue JWT
    API-->>UI: Token + safe user profile
    UI-->>User: Authenticated application
```

### Ticket booking
```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant API as FastAPI
    participant S as Booking Service
    participant DB as SQLite
    User->>UI: Select ticket quantity
    UI->>API: POST /api/events/{id}/book + JWT
    API->>S: Validate user and request
    S->>DB: Begin transaction
    S->>DB: Read/check event and available seats
    S->>DB: Insert booking + decrement seats
    S->>DB: Commit transaction
    API-->>UI: Booking confirmation
    UI-->>User: Updated booking and inventory
```

### Cancellation
```mermaid
sequenceDiagram
    actor User
    participant UI as React SPA
    participant API as FastAPI
    participant S as Booking Service
    participant DB as SQLite
    User->>UI: Cancel confirmed booking
    UI->>API: POST /api/bookings/{id}/cancel + JWT
    API->>S: Check ownership and event start
    S->>DB: Begin transaction
    S->>DB: Change status + restore seats
    S->>DB: Commit transaction
    API-->>UI: Cancellation result
```

## 6. Transaction and concurrency requirements
Booking must not be implemented as an unprotected read-then-write sequence. Use a database transaction and an atomic conditional inventory update, conceptually:

`UPDATE events SET seats_available = seats_available - :qty WHERE id = :id AND seats_available >= :qty AND date_time > :now`

Check affected row count. If it is not exactly one, reject the request. Insert the booking in the same transaction. If insertion fails, rollback the seat update.

Cancellation must similarly:
1. Load and validate booking ownership/status and event start.
2. In a transaction, ensure the booking is still confirmed.
3. Change status to cancelled only once.
4. Restore seats in the same transaction.
5. Roll back both changes on any failure.

Adding seats must use a database-side increment rather than calculating an absolute inventory value from a prior read:

`UPDATE events SET seats_available = seats_available + :seats WHERE id = :id`

Editing event details must not set `seats_available`; inventory changes remain limited to booking, cancellation, and the dedicated add-seats operation. New and updated event date/times must be timezone-aware and strictly in the future.

SQLite has write-locking behavior. Use short transactions, configure a reasonable busy timeout, and test the conditional update behavior. Do not claim high-scale distributed concurrency guarantees.

Services use application-level errors; the HTTP boundary translates those errors to the established status and `{ "detail": "...", "code": "..." }` response shape.

## 7. Authentication and authorization
- Passwords: Argon2 hash; never plaintext.
- JWT: signed access token with subject/user ID, role or role loaded from DB, issued-at and expiry.
- Validate signature and expiry on every protected request.
- Use a `get_current_user` dependency.
- Use `require_admin` dependency for admin-only endpoints.
- Prefer loading current role from the database so a demoted admin does not retain stale privileges until token expiry.
- Ownership check must compare booking.user_id to current_user.id.
- Return safe, consistent errors; do not leak password or token data.

## 8. Configuration
Backend environment variables:
- `DATABASE_URL` (default local SQLite path)
- `JWT_SECRET_KEY` (required outside local demo; strong random secret)
- `JWT_ALGORITHM` (e.g. HS256)
- `ACCESS_TOKEN_EXPIRE_MINUTES`
- `FRONTEND_ORIGIN`
- Optional `ADMIN_EMAIL` and one-time bootstrap mechanism; never include a default production password.

Frontend:
- `VITE_API_BASE_URL`

Provide `.env.example` with placeholders only. Ensure `.env`, SQLite database files, virtual environments, `node_modules`, build output and caches are ignored by Git.

## 9. Operational endpoints
- `GET /health`: basic process health (no secrets).
- `GET /docs`: FastAPI Swagger UI for development.
- `GET /openapi.json`: generated API contract.

## 10. Architecture decisions
- SQLite is acceptable per assessment and is a persistent database, unlike in-memory storage.
- Use SQLAlchemy 2.x style models and sessions.
- Store timestamps in UTC; return ISO 8601 timestamps with timezone information. Frontend may display local time.
- Store money as integer minor units (paise) or fixed-precision decimal. Recommended: integer paise internally to avoid floating-point errors; API may present decimal rupee values consistently. Document representation. Never use binary floating point for money calculations.
- Event `seats_available` is the available inventory field requested by the assessment; no separate total capacity is required.
- Event deletion with existing booking history is rejected to preserve referential integrity.
- Payment is not implemented; booking total is a record/calculation only.
