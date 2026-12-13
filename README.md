# Incubyte Event Ticket Booking System

Gather is a full-stack application for discovering upcoming events, booking tickets, managing bookings, and administering event inventory. It was built for the Incubyte event-ticket-booking assessment.

## Problem statement

Event attendees need a straightforward way to find events and book tickets without overselling available inventory. Event administrators need to manage listings and seat availability while preserving booking history. The backend is authoritative for identity, authorization, inventory, prices, and booking state.

## Key features

- Account registration, login, expiring JWT authentication, and logout.
- Upcoming event discovery with name, venue, category, date, and price filters.
- Event details, ticket quantity selection, server-calculated totals, and booking confirmation.
- Booking history and detail views; owner-only cancellation with inventory restoration.
- Admin event creation, editing, deletion where booking history permits, and atomic seat additions. Editing event details does not overwrite live inventory.
- Responsive React UI with loading, empty, validation, success, and error states.
- Isolated SQLite test databases and tests for booking/cancellation integrity and concurrency.

## Technology stack

- Backend: Python, FastAPI, Pydantic, SQLAlchemy 2.x, SQLite, PyJWT, Argon2 password hashing.
- Frontend: React, TypeScript, Vite, Tailwind CSS, React Router.
- Tests: pytest, Vitest, React Testing Library, and HTTPX/FastAPI TestClient.

## Architecture

The application is a layered monolith: the browser runs a React SPA; the SPA calls the FastAPI REST API with JSON and a bearer token; routers use services and SQLAlchemy models to access SQLite.

- Backend routers, schemas, services, dependencies, and security utilities are under `backend/app/`.
- The React application, API client, auth context, pages, and shared UI are under `frontend/src/`.
- The application creates tables from SQLAlchemy metadata at startup and during admin bootstrap. Alembic migrations are not currently provided.

See [System Architecture](docs/02_SYSTEM_ARCHITECTURE.md) and [API Specification](docs/04_API_SPECIFICATION.md) for further details.

## Database design

The database contains:

- `users`: normalized unique email, Argon2 password hash, and `user`/`admin` role.
- `events`: unique event code, UTC date/time, integer ticket-price paise, and non-negative available seats.
- `bookings`: user/event foreign keys, positive ticket quantity, price snapshot, total, timestamp, and `confirmed`/`cancelled` status.

Booking and cancellation update inventory and booking state atomically. Money is stored and calculated as integer paise; API prices are decimal rupee strings. `seats_available` represents current unbooked inventory. Event history is retained by rejecting deletion when bookings exist.

See [Database Design](docs/03_DATABASE_DESIGN.md).

## Project structure

```text
backend/
  app/
    dependencies/  routers/  services/  utils/
    cli.py  config.py  database.py  main.py  models.py  schemas.py
  tests/
frontend/
  src/
    auth/  components/  pages/  services/  test/  types/
docs/                 Assessment requirements and implementation specifications
prompts/              Copilot prompt extracts and a redacted chat export; full history remains outstanding
reference/            Supplied assessment document
screenshots/          Genuine screenshots of the running application
TEST_REPORT.md        Final automated and manual verification results
```

## Prerequisites

- Python 3.11 or newer.
- Node.js 20.19+ or 22.12+ and npm.
- PowerShell commands below are written for Windows. Use equivalent commands on other operating systems.

## Environment configuration

The root `.env.example` is the backend template. It contains placeholders, not usable production secrets. The frontend template is `frontend/.env.example`; `VITE_API_BASE_URL` is a public API URL, not a secret.

Backend settings:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | SQLAlchemy database URL; the default SQLite file is relative to `backend/`. |
| `JWT_SECRET_KEY` | Signing key. Replace the placeholder with a random value of at least 32 characters. |
| `JWT_ALGORITHM` | JWT signing algorithm; default is `HS256`. |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Positive access-token lifetime; default is 60 minutes. |
| `FRONTEND_ORIGIN` | The single allowed browser origin for CORS; default is `http://localhost:5173`. |

Generate a signing key locally:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Never commit `.env`, `.env.local`, credentials, or database files. Keep the configured frontend origin aligned with the actual Vite origin.

## Backend setup, database initialization, and admin bootstrap

From the repository root:

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
```

Edit `backend\.env` and set a private `JWT_SECRET_KEY` before starting the API. The default `DATABASE_URL` creates `backend\event_booking.db` when the backend starts.

Create the first administrator. The CLI asks for a password and confirmation; it does not have a default password:

```powershell
.\.venv\Scripts\python.exe -m app.cli create-admin --email admin@example.com --name "Administrator"
```

The CLI initializes the schema if needed and creates or promotes the supplied account. Start the API from the same `backend/` directory:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API is at `http://localhost:8000`; development OpenAPI documentation is at `http://localhost:8000/docs`; health check is `http://localhost:8000/health`.

## Frontend setup and run

In a second terminal from the repository root:

```powershell
Set-Location .\frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Vite serves the frontend at `http://localhost:5173`. The default `VITE_API_BASE_URL` points to `http://localhost:8000/api`. If either service uses a different origin, update the frontend URL and backend `FRONTEND_ORIGIN`.

## API endpoint overview

Protected endpoints require `Authorization: Bearer <access_token>`. Event reads and booking actions require an authenticated account; event mutations require an administrator.

| Method | Path | Access |
|---|---|---|
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Authenticated |
| `GET` | `/api/events` | Authenticated; upcoming events |
| `GET` | `/api/events/search` | Authenticated; combinable filters and pagination |
| `GET` | `/api/events/{event_id}` | Authenticated |
| `POST` | `/api/events` | Admin |
| `PUT` / `DELETE` | `/api/events/{event_id}` | Admin |
| `POST` | `/api/events/{event_id}/add-seats` | Admin |
| `POST` | `/api/events/{event_id}/book` | Authenticated |
| `GET` | `/api/bookings/me` | Authenticated; own bookings |
| `GET` | `/api/bookings/{booking_id}` | Booking owner |
| `POST` | `/api/bookings/{booking_id}/cancel` | Booking owner |
| `GET` | `/health` | Public |

See [API Specification](docs/04_API_SPECIFICATION.md) and `/docs` for request/response details.

## Tests and verification

From `backend/`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
.\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing -q
```

From `frontend/`:

```powershell
npm run test -- --reporter=dot
npm run lint
npm run build
```

The latest recorded command output, test counts, warnings, security checks, and manual smoke-test scope are in [TEST_REPORT.md](TEST_REPORT.md).

## Security considerations

- Passwords use Argon2 hashing; registration cannot assign an admin role.
- JWTs are signed with an environment-configured key, have an expiry, and are validated on protected requests.
- Backend dependencies enforce admin permissions and booking ownership.
- Pydantic schemas validate and normalize inputs; ORM queries are parameterized.
- CORS allows the configured frontend origin. Use HTTPS and a strong secret in any deployed environment.
- The frontend stores the access token in `sessionStorage` and removes it on logout or an unauthorized response. JavaScript running in the origin can access this token; a cross-site scripting flaw would therefore be a residual risk.
- The pinned backend dependency set and frontend dependencies had no known advisories in the recorded `pip-audit` and `npm audit` runs.

## Known limitations

- Event list/search endpoints return upcoming events only.
- Event descriptions are not included in the current event API response.
- SQLite write locking limits concurrent write throughput and does not provide distributed concurrency guarantees.
- There is no payment processing, refund handling, QR ticket, or email/SMS notification functionality.
- Schema creation uses SQLAlchemy metadata; there is no migration framework yet.
- The assessment's complete AI conversation export requirement remains **NOT DONE**. A reviewed Copilot JSON export is available only as a separately redacted derivative. It has no dedicated session-ID field, though a session-state UUID appears in file paths, and it does not establish complete Copilot history. Original ChatGPT and Antigravity exports remain **NOT DONE**. See [prompts/README.md](prompts/README.md).

## Screenshots

These are genuine screenshots captured from the running application with synthetic test accounts and events. During full-page capture only, the sticky header was placed in normal document flow to prevent it obscuring page content; application data and page content were not altered.

| Screen | Evidence |
|---|---|
| Registration | [01-registration-page.png](screenshots/01-registration-page.png) |
| Login | [02-login-page.png](screenshots/02-login-page.png) |
| Event listing | [03-event-listing.png](screenshots/03-event-listing.png) |
| Event search and filter | [04-event-search-filter.png](screenshots/04-event-search-filter.png) |
| Event details | [05-event-details.png](screenshots/05-event-details.png) |
| Ticket quantity and total | [06-booking-quantity.png](screenshots/06-booking-quantity.png) |
| Booking confirmation; inventory decreased | [07-booking-confirmation.png](screenshots/07-booking-confirmation.png) |
| My Bookings | [08-my-bookings.png](screenshots/08-my-bookings.png) |
| Booking details | [08a-booking-details.png](screenshots/08a-booking-details.png) |
| Cancellation confirmation | [09-booking-cancellation.png](screenshots/09-booking-cancellation.png) |
| Cancelled booking | [10-booking-cancelled.png](screenshots/10-booking-cancelled.png) |
| Admin event management | [11-admin-event-management.png](screenshots/11-admin-event-management.png) |
| Event creation | [12-admin-event-creation.png](screenshots/12-admin-event-creation.png) |
| Event editing | [13-admin-event-editing.png](screenshots/13-admin-event-editing.png) |
| Inventory restored | [14-inventory-restored.png](screenshots/14-inventory-restored.png) |

## My AI Usage

GitHub Copilot (Copilot SDK in VS Code) assisted with backend and frontend implementation, regression-test design, debugging, and documentation. It was most useful for surfacing cross-layer defects—such as stale inventory in the event-edit form—and for developing a synchronized reproduction of the lost-update race in seat additions.

AI-generated code and test suggestions were reviewed against the API, schemas, service behavior, and assessment requirements. The regression tests were run against the old implementation before their fixes, followed by focused and full automated suites; local manual workflows and screenshots provided additional checks. Review also caught an outdated test setup that attempted to create a past event through the API after future-date validation was introduced. That fixture was changed to seed historical data directly. Suggestions were not treated as verified until the resulting behavior was observed in tests or local workflows.

AI assistance accelerated implementation, debugging, test creation, and documentation, but reproducing failures was what made several subtle issues understandable. In particular, tracing event updates across the request schema, service, and edit form clarified why inventory must stay outside the normal update contract; synchronizing concurrent requests made a lost update observable and motivated a database-side increment. Writing regression tests before fixes reinforced the value of explicit validation at API boundaries and of testing database behavior rather than inferring it from sequential outcomes. Reviewing service and router responsibilities also deepened my understanding of keeping business errors separate from HTTP handling.

Generated suggestions were treated as proposals: I checked them against the existing API and data model, inspected the diff, and relied on targeted and full test runs to validate behavior. In a future project, I would work in smaller test-first slices and preserve complete AI interaction records—including tool exchanges—as I go. The recovered prompt extracts are useful evidence, but they do not replace full conversation exports.

The 11 recovered VS Code Copilot prompt texts and available response texts in [prompts/vscode-copilot/](prompts/vscode-copilot/) remain partial extracts. A separate uploaded Copilot JSON export was also reviewed; because it contained credential-like strings, emails, and local paths, only a redacted derivative is included at [prompts/github-copilot-chat-history-redacted.json](prompts/github-copilot-chat-history-redacted.json). It contains 20 request records and serialized tool activity. No dedicated session-ID field exists, but a session-state UUID appears in file paths; this does not establish complete Copilot history. The overall AI conversation export requirement remains **NOT DONE**; original ChatGPT and Antigravity exports remain **NOT DONE**. See [prompts/README.md](prompts/README.md) for details.
