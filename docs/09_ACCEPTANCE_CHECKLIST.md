# Final Assessment Acceptance Checklist

Status reflects repository inspection, automated test output, and documented manual walkthroughs as of 2026-12-12. The source requirements are the assessment, [PRD](01_PRD.md), [TDD Test Plan](06_TDD_TEST_PLAN.md), and this project's delivery policy.

`PASS` means evidence was observed; `PARTIAL` means there is an implementation or verification limitation; `NOT DONE` means a mandatory deliverable remains missing.

## Backend

| Requirement | Status and evidence |
|---|---|
| FastAPI application starts | **PASS** — health endpoint and local API smoke checks. |
| Application uses persistent SQLite, not in-memory storage | **PASS** — configured via `DATABASE_URL`; temporary SQLite used for tests and smoke workflows. |
| User registration works | **PASS** — API/component tests and Phase 9 browser walkthrough. |
| Passwords are securely hashed | **PASS** — Argon2 hashing and verification in `backend/app/utils/security.py`. |
| Login returns a valid expiring JWT | **PASS** — token includes required claims and configured expiry; signature key must be at least 32 characters. |
| Protected endpoints reject missing/invalid tokens | **PASS** — auth dependency and API tests. |
| Admin endpoints reject normal users | **PASS** — backend role dependency and API tests. |
| Event codes are unique on create/update | **PASS** — model constraints and event API tests. |
| Upcoming event listing works | **PASS** — API and frontend tests; listing intentionally excludes past events. |
| Event descriptions are returned by the event API | **PARTIAL** — descriptions are not included in the current API response; this limitation is documented. |
| Search by name and venue works | **PASS** — search/filter API and frontend tests. |
| Category, date-range, and price-range filters work | **PASS** — schemas, service, and API tests; browser screenshot verifies combined name/category filtering. |
| Admin can create, update, and delete eligible events | **PASS** — API tests and local admin walkthrough; deletion with history is rejected. |
| Admin can add seats | **PASS** — API tests and Phase 8 manual admin walkthrough. |
| User can book an integer quantity of at least one | **PASS** — schema, API tests, and browser workflow. |
| Booking cannot exceed available seats | **PASS** — conditional inventory update and insufficient-inventory/concurrency tests. |
| Past/started event cannot be booked | **PASS** — service/API tests. |
| Failed booking does not mutate inventory | **PASS** — rollback tests. |
| Booking stores user, event, tickets, price snapshot, total, timestamp, and status | **PASS** — model and API tests. |
| Historical total is unchanged by later event-price changes | **PASS** — price-snapshot test. |
| Users can view only their own bookings | **PASS** — owner enforcement and API tests. |
| Only the booking owner can cancel | **PASS** — ownership checks and API tests; admin status alone does not grant ownership. |
| Cancellation is rejected after event start | **PASS** — service/API tests. |
| Repeated cancellation is rejected | **PASS** — cancellation tests and manual smoke walkthrough. |
| Cancellation restores seats exactly once | **PASS** — atomic cancellation and repeated/concurrent cancellation tests. |
| Booking/cancellation use atomic transactions | **PASS** — rollback and concurrency tests; SQLite write-throughput remains limited. |
| API errors are consistent and useful | **PASS** — application handlers return normalized error payloads; validation details avoid leaking internals. |

## Frontend

| Requirement | Status and evidence |
|---|---|
| Registration and login forms work | **PASS** — frontend tests and genuine screenshots. |
| Upcoming event dashboard works | **PASS** — API-backed listing and screenshot. |
| Search and filters work | **PASS** — component tests and filtered-results screenshot. |
| Book action is unavailable for sold-out/started events | **PASS** — UI eligibility logic backed by server validation. |
| User can choose quantity and see total | **PASS** — booking UI tests and screenshot. |
| Booking confirmation and errors are clear | **PASS** — component/API error-state tests and confirmation screenshot. |
| My Bookings displays the authenticated user's bookings | **PASS** — owner-scoped endpoint, frontend tests, and screenshot. |
| Eligible booking cancellation works | **PASS** — confirmation dialog, API state update, and cancellation screenshots. |
| Admin can create/edit/delete events and add seats | **PASS** — admin API/UI tests and Phase 8 walkthrough; screenshots show management, create, and edit screens. |
| Non-admin cannot access admin UI | **PASS** — route guards and frontend tests; backend authorization remains authoritative. |
| Loading, empty, and error states exist | **PASS** — frontend tests and implemented shared states. |
| Responsive on mobile, tablet, and desktop | **PARTIAL** — responsive styles and browser captures at narrow and wide layouts exist; no device/assistive-technology matrix was run. |
| No fake data or nonfunctional controls in the delivered app | **PASS** — screenshots use API-backed synthetic data; production screens call the implemented API. |

## Testing and engineering process

| Requirement | Status and evidence |
|---|---|
| Tests were written before core backend implementation | **PARTIAL** — the phase instructions required test-first work and the test suite covers the requested behaviors, but a separate recorded red-run for every change is not retained. |
| Red-Green-Refactor progression is visible in history | **PARTIAL** — implementation is split into descriptive phase commits; commit history alone does not prove each RED/GREEN/REFACTOR cycle. |
| Backend suite passes | **PASS** — `pytest -q`: 59 passed; one Starlette/HTTPX deprecation warning. |
| Frontend suite passes | **PASS** — `npm run test -- --reporter=dot`: 28 passed in two files. |
| Python and frontend dependency audits pass | **PASS** — `python -m pip_audit` and `npm audit` each reported zero known advisories after updating vulnerable backend pins. |
| Fresh dependency installation is verified | **PARTIAL** — backend pins installed successfully in the existing virtual environment; a new venv and frontend `npm ci` were not repeated in this pass. |
| Booking inventory and cancellation edge cases are tested | **PASS** — rollback, price snapshot, insufficient inventory, concurrent booking, and concurrent cancellation tests. |
| Git commits are frequent and descriptive | **PASS** — implementation and verification are split into phase commits. |
| AI co-author trailers are present on AI-assisted commits | **PASS** — all commits on `master` were checked, including the dependency-fix and final documentation commits. |
| Code is organized and maintainable | **PASS** — backend layers and frontend pages/services/components are separated; tests pass. |

## Submission and evidence

| Requirement | Status and evidence |
|---|---|
| Fresh repository; first commit after assessment receipt | **PARTIAL** — an initialization commit exists, but the assessment receipt date and repository provenance cannot be independently established from the available workspace. |
| README includes setup/run instructions for backend and frontend | **PASS** — [README](../README.md) documents configuration, bootstrap, run, and test commands. |
| README contains the exact `My AI Usage` heading | **PASS** — present in [README](../README.md). |
| Genuine screenshots are included | **PASS** — 15 application screenshots are under `screenshots/` and linked from the README. |
| Actual test report is included | **PASS** — see [TEST_REPORT.md](../TEST_REPORT.md). |
| Complete, unedited AI conversation exports are in `prompts/` | **NOT DONE** — prompt/response evidence from one local Copilot session is now in `prompts/vscode-copilot/`, but it omits tool interactions and is not a complete export. Other AI-session exports remain unverified; see [prompts/README.md](../prompts/README.md). |
| No secrets or credentials are committed | **PARTIAL** — current `master` contains only placeholder environment templates, but a separate local agent-checkpoint ref contains an unverified 64-character JWT signing value in historical `.env.example` content. Treat it as exposed if used; see [TEST_REPORT.md](../TEST_REPORT.md). No history was rewritten. |
| Public GitHub URL or verified Git bundle is available | **PARTIAL** — no remote is configured. A verified master-only bundle is available, but it is provisional: mandatory AI exports are missing and local agent-checkpoint refs are intentionally excluded. |
| Optional deployed app was tested end-to-end | **PARTIAL** — no public deployment was created; local workflows were tested. Deployment is optional. |

## Outstanding before submission

1. Export every assessment-related AI conversation in full and place the original exports in `prompts/`; do not use summaries as substitutes.
2. Treat the JWT value in the local agent-checkpoint ref as compromised and rotate any deployment key that may have used it. Do not push or bundle all refs. Do not rewrite history without explicit approval.
3. Use the verified master-only bundle only after adding the mandatory AI exports, or provide an authorized public repository URL after confirming exactly which refs will be shared.
4. If submission requires a deployment, deploy and verify it separately; deployment was optional in the assessment.
