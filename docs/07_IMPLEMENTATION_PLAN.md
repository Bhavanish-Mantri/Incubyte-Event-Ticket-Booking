# Implementation Plan
## Incremental delivery sequence

## Phase 0 — Repository and project bootstrap
- Create a fresh repository specifically for this assessment.
- Add source assessment PDF to `reference/`.
- Create backend and frontend folders.
- Add `.gitignore`, `.env.example`, README skeleton.
- Initialize Git and make a truthful initial commit after assessment receipt.
- Do not reuse another Incubyte kata repository.

Exit criteria: both backend and frontend can be started with minimal placeholder health/home screens.

## Phase 1 — Backend foundation
- Create Python virtual environment.
- Install FastAPI, Uvicorn, SQLAlchemy, Pydantic settings, PyJWT, pwdlib/Argon2, pytest, HTTPX.
- Configure settings and SQLite engine/session.
- Enable SQLite foreign keys and busy timeout.
- Add `/health`.
- Add test database fixture.

Exit criteria: app starts, database connection works, health test passes.

## Phase 2 — Models and schemas
- Define User, Event, Booking models.
- Define request/response schemas.
- Add constraints and indexes.
- Add safe admin bootstrap CLI.
- Test model constraints and relationships.

Exit criteria: tables initialize and model tests pass.

## Phase 3 — Authentication (TDD)
- Write registration tests first.
- Implement registration and password hashing.
- Write login/JWT tests.
- Implement login and token verification.
- Add current-user dependency and role dependency.

Exit criteria: auth test matrix passes; no password hash leaks.

## Phase 4 — Event management (TDD)
- Create event tests before endpoints.
- Implement admin create/update/delete.
- Implement upcoming list and combined search/filter.
- Implement add-seats endpoint.
- Enforce event code uniqueness and delete-history policy.

Exit criteria: event tests pass for admin and user roles.

## Phase 5 — Booking and cancellation (highest-risk logic)
- Write validation tests first.
- Implement transactional conditional inventory decrement and booking insert.
- Implement immutable price snapshot.
- Implement own-bookings query.
- Write cancellation tests first.
- Implement atomic status transition and inventory restoration.
- Add race/concurrency tests appropriate to SQLite.

Exit criteria: no overbooking, no double restoration, no invalid inventory mutation.

## Phase 6 — Frontend foundation
- Create React + Vite + TypeScript.
- Install and configure Tailwind according to current official Vite integration.
- Add routing, app layout, typed API client, auth context.
- Add common UI primitives and responsive design tokens.

Exit criteria: frontend builds and navigation shell works.

## Phase 7 — Frontend workflows
Implement in order:
1. Register/login.
2. Event listing.
3. Search and filters.
4. Booking dialog.
5. My Bookings and cancellation.
6. Admin event management and add seats.
7. Loading, empty, error, confirmation and responsive states.

Write component tests as each slice is added.

## Phase 8 — Integration and hardening
- Run backend and frontend together.
- Walk through all user and admin workflows.
- Verify authorization by calling APIs directly, not only via UI.
- Verify all business rules and inventory integrity.
- Check CORS, environment configuration and secrets.
- Check mobile/tablet/desktop layouts.
- Run full test suites and production frontend build.

## Phase 9 — Submission
- Complete README and API documentation.
- Add architecture/database diagrams.
- Capture genuine application screenshots.
- Generate test report from actual run.
- Add `My AI Usage` section to README.
- Preserve complete AI chat exports in `prompts/`.
- Verify AI co-author trailers in relevant commits.
- Verify new repository and initial commit date.
- Optionally deploy and test deployed flows.
- Submit public GitHub URL or verified Git bundle.

## Suggested commit sequence
Use meaningful commits that reflect actual work. Example sequence:
- `chore: initialize assessment repository`
- `test: add health endpoint test`
- `feat: add FastAPI application foundation`
- `test: cover user registration validation`
- `feat: implement user registration`
- `test: cover JWT login and protected routes`
- `feat: implement JWT authentication`
- `test: cover event management rules`
- `feat: implement event management endpoints`
- `test: cover ticket booking inventory rules`
- `feat: implement transactional ticket booking`
- `test: cover booking cancellation and seat restoration`
- `feat: implement booking cancellation`
- `feat: build event discovery frontend`
- `feat: build booking and account workflows`
- `feat: build admin event management`
- `docs: complete setup and assessment documentation`

Only use a commit message when the corresponding work has actually been completed. If AI contributed, append the required co-author trailer.
