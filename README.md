# Incubyte Event Ticket Booking System

A full-stack event ticket booking application with a FastAPI/SQLAlchemy backend and a React, TypeScript, and Vite frontend. Authenticated users can discover upcoming events, book tickets, view their booking history, and cancel eligible bookings. Admins can manage events and inventory.

## Requirements

- Python 3.11 or newer
- Node.js 20.19+ or 22.12+ (or a newer supported release) and npm
- Windows PowerShell examples are shown below; equivalent commands can be used on other platforms.

## Local setup

### Backend

From the repository root, open a PowerShell terminal:

```powershell
Set-Location .\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item ..\.env.example .env
```

Edit `backend\.env` before starting the application:

- Set `JWT_SECRET_KEY` to a unique random value. Generate one with:
  `.\.venv\Scripts\python.exe -c "import secrets; print(secrets.token_urlsafe(48))"`
- Set `DATABASE_URL` to the desired persistent database. The example uses `sqlite:///./event_booking.db`, resolved relative to the `backend` directory.
- Keep `FRONTEND_ORIGIN` aligned with the URL serving the frontend (the default Vite URL is `http://localhost:5173`).

Create the initial admin account. The CLI prompts for the password twice and does not provide a default credential:

```powershell
.\.venv\Scripts\python.exe -m app.cli create-admin --email admin@example.com --name "Administrator"
```

This command initializes the database schema if needed. Start the API in the same `backend` directory:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```

The API is available at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs`.

### Frontend

In a second PowerShell terminal from the repository root:

```powershell
Set-Location .\frontend
npm ci
Copy-Item .env.example .env.local
npm run dev
```

The frontend is available at `http://localhost:5173`. Its `VITE_API_BASE_URL` setting points to the backend API. If you use a different frontend port, update both `FRONTEND_ORIGIN` in `backend\.env` and the Vite URL before restarting the services.

### Environment and data safety

The committed `.env.example` contains placeholders only. Do not commit `.env`, `.env.local`, JWT secrets, or local database files. The default development database is persistent; back it up before changing or removing it. Tests use isolated SQLite databases.

## Verification commands

Run backend commands from `backend`:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

Run frontend commands from `frontend`:

```powershell
npm run test -- --reporter=dot
npm run lint
npm run build
```

## Verification report — 2026-12-11

- Backend: `pytest -q` — 59 passed; one Starlette/AnyIO deprecation warning.
- Frontend: `npm run test -- --reporter=dot` — 28 passed; `npm run lint` — passed; `npm run build` — passed.
- Dependency check: `npm audit` — zero known frontend dependency vulnerabilities reported.
- Manual end-to-end smoke: registration/login, event search/filter/detail, booking, booking history/detail, cancellation, repeat-cancellation rejection, inventory changes, admin event create/update/add-seats, and deletion conflict/success were exercised against a local API and a fresh temporary SQLite database.

## Known limitations

- The event listing and search APIs return upcoming events only.
- Event descriptions are not included in the current event API response.
- SQLite is suitable for this assessment and local use; its write-locking behavior limits high-throughput concurrent writes and does not provide distributed concurrency guarantees.
- Booking totals are records only. Payment processing, refunds, QR tickets, and email/SMS notifications are out of scope.

## My AI Usage

GitHub Copilot (Copilot SDK in VS Code) was used during this assessment to help implement application features and tests, investigate test failures, and review integration and security concerns. AI-generated changes were checked against the project specifications and exercised with automated tests and local end-to-end workflows. AI assistance accelerated implementation and review, but it did not replace validating behavior against the actual API or checking test output; generated suggestions still required scrutiny for correctness and security.

## Assessment artifacts

The original assessment also requests genuine application screenshots and complete, unedited AI conversation exports under `prompts/`. These artifacts should be added before submission; summaries or placeholder files are not substitutes for complete exports.
