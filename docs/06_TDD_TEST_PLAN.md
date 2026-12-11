# TDD Test Plan
## Test-first implementation requirements

## 1. TDD workflow
For each behavior:
1. RED — write a focused test that fails for the expected reason.
2. GREEN — implement the minimum code to pass.
3. REFACTOR — improve structure while keeping tests green.
4. Run the relevant suite and record results.
5. Commit the meaningful slice. Add the AI co-author trailer when AI contributed.

Do not write all implementation first and tests afterward. Commit history should make the test-first progression credible.

## 2. Backend test layers
- Unit tests: service/business logic and validation.
- API tests: FastAPI TestClient against an isolated temporary SQLite database.
- Authorization tests: role and ownership checks.
- Transaction/inventory tests: inventory unchanged on failure and restored exactly once.
- Avoid using the real development database in tests.

## 3. Test matrix

### Authentication
| ID | Scenario | Expected |
|---|---|---|
| AUTH-01 | Register valid user | 201; safe user returned |
| AUTH-02 | Register duplicate email | 409 |
| AUTH-03 | Register malformed email | 422 |
| AUTH-04 | Password stored hashed | Plain password not present in DB |
| AUTH-05 | Login valid credentials | 200; JWT returned |
| AUTH-06 | Login wrong password | 401 |
| AUTH-07 | Access protected endpoint without token | 401 |
| AUTH-08 | Expired/invalid token | 401 |
| AUTH-09 | Public registration cannot self-assign admin | Role remains user |

### Event management
| ID | Scenario | Expected |
|---|---|---|
| EVT-01 | Admin creates valid event | 201 |
| EVT-02 | Normal user creates event | 403 |
| EVT-03 | Duplicate event code | 409 |
| EVT-04 | List events | Upcoming events only |
| EVT-05 | Search by name/venue/category | Matching events |
| EVT-06 | Filter by date and price ranges | Matching events |
| EVT-07 | Invalid range | 422 |
| EVT-08 | Admin updates event | 200 |
| EVT-09 | Update to another event's code | 409 |
| EVT-10 | Normal user updates/deletes event | 403 |
| EVT-11 | Delete event with no bookings | 204 |
| EVT-12 | Delete event with booking history | 409 |
| EVT-13 | Add positive seats as admin | Inventory increases |
| EVT-14 | Normal user adds seats | 403 |

### Booking
| ID | Scenario | Expected |
|---|---|---|
| BOOK-01 | Book 1 available ticket | 201; seats -1 |
| BOOK-02 | Book several available tickets | 201; seats decrease correctly |
| BOOK-03 | Book exactly all remaining seats | Success; seats 0 |
| BOOK-04 | Book more than available | 409; seats unchanged |
| BOOK-05 | Book zero tickets | 422; seats unchanged |
| BOOK-06 | Book negative tickets | 422; seats unchanged |
| BOOK-07 | Book fractional tickets | 422; seats unchanged |
| BOOK-08 | Book past/started event | 409; seats unchanged |
| BOOK-09 | Book nonexistent event | 404 |
| BOOK-10 | Verify total calculation | Unit price snapshot × quantity |
| BOOK-11 | Change event price after booking | Existing booking total unchanged |
| BOOK-12 | Simultaneous requests for last seats | No overselling; only valid quantity succeeds |

### Booking history and cancellation
| ID | Scenario | Expected |
|---|---|---|
| CAN-01 | User views own bookings | Only own bookings |
| CAN-02 | User cancels own confirmed booking before event | Cancelled; seats restored |
| CAN-03 | User cancels another user's booking | 403 or consistently chosen 404; unchanged |
| CAN-04 | Cancel already cancelled booking | 409; seats unchanged |
| CAN-05 | Cancel after event starts | 409; unchanged |
| CAN-06 | Cancel restores exact ticket count | Inventory increases exactly once |
| CAN-07 | Two cancellation requests race | One cancellation succeeds; restore once |

## 4. Frontend tests
- Registration required fields and validation.
- Login error and success states.
- Event cards display API-provided data.
- Search/filter inputs update query/results.
- Sold-out and started events have disabled Book action.
- Booking quantity cannot be below 1 or exceed displayed availability.
- Total updates when quantity changes.
- Booking success and error states.
- My Bookings renders confirmed/cancelled statuses.
- Cancel action requires confirmation.
- Admin controls appear only for admin role.
- Normal user cannot access admin route.
- API 401 clears session and redirects appropriately.

## 5. Test tooling and commands
Backend:
- `pytest`
- `pytest --cov=app --cov-report=term-missing` (if pytest-cov is installed)

Frontend:
- `npm run test`
- `npm run test:coverage` (if configured)

Record actual commands, date, total tests, passed, failed, skipped, and coverage if measured in `TEST_REPORT.md`. Never insert illustrative numbers as real results.

## 6. Test data
Use deterministic fixtures:
- Admin user
- Two regular users
- Upcoming event with a known price and seat count
- Started/past event
- Event with booking history

Use a controllable/frozen clock or inject a time provider for reliable boundary tests. Avoid tests that depend on the actual wall clock where possible.

## 7. Definition of done for a feature
- Failing test existed before implementation.
- Relevant test passes.
- Error cases covered.
- Authorization and data integrity considered.
- No unrelated tests regress.
- Code is readable and typed/documented where useful.
- Git commit is descriptive and has AI co-author trailer if applicable.
