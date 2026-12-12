# REST API Specification
Base path: `/api`

All protected endpoints require:
`Authorization: Bearer <access_token>`

JSON request/response bodies. Dates use ISO 8601 with timezone. API errors should use a consistent shape, for example:
```json
{
  "detail": "Human-readable explanation",
  "code": "VALIDATION_ERROR"
}
```

## 1. Authentication

### POST `/auth/register`
Public.
Request:
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "StrongPassword123!"
}
```
Success: `201 Created`
```json
{
  "id": 1,
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "role": "user",
  "created_at": "2026-12-11T10:00:00Z"
}
```
Errors: `422` invalid input; `409` duplicate email.

### POST `/auth/login`
Public.
Request:
```json
{
  "email": "aarav@example.com",
  "password": "StrongPassword123!"
}
```
Success: `200 OK`
```json
{
  "access_token": "<jwt>",
  "token_type": "bearer",
  "expires_in": 3600,
  "user": {
    "id": 1,
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "role": "user"
  }
}
```
Invalid credentials: `401 Unauthorized`.

## 2. Events

### POST `/events`
Admin only.
Request:
```json
{
  "event_code": "CONCERT-001",
  "name": "Summer Music Night",
  "venue": "Jaipur Exhibition Centre",
  "category": "concert",
  "date_time": "2027-02-20T18:30:00+05:30",
  "ticket_price": "1500.00",
  "seats_available": 250
}
```
Success: `201 Created`; duplicate code: `409`; invalid fields: `422`.
Event codes are trimmed and normalized to uppercase. Event category is normalized to lowercase. `date_time` must include a timezone and represent a future instant; ticket prices and initial seats must be non-negative.

### GET `/events`
Authenticated user/admin.
Query: `page`, `page_size` (or documented limit/offset).
Returns upcoming events only, ordered by date/time ascending.
Suggested response:
```json
{
  "items": [
    {
      "id": 1,
      "event_code": "CONCERT-001",
      "name": "Summer Music Night",
      "venue": "Jaipur Exhibition Centre",
      "category": "concert",
      "date_time": "2027-02-20T13:00:00Z",
      "ticket_price": "1500.00",
      "seats_available": 250
    }
  ],
  "page": 1,
  "page_size": 20,
  "total": 1
}
```

### GET `/events/search`
Authenticated user/admin.
Supported query parameters (combinable):
- `name`
- `venue`
- `category`
- `from_datetime`
- `to_datetime`
- `min_price`
- `max_price`
- `page`
- `page_size`

Only upcoming events. Validate date and price ranges. Return same paginated shape as `GET /events`.

### PUT `/events/{event_id}`
Admin only. Request contains the editable event details (`event_code`, `name`, `venue`, `category`, `date_time`, and `ticket_price`); `seats_available` is not an editable field in this operation. An edit must preserve the current inventory, including inventory already reduced by bookings. Reject a duplicate event code belonging to another event (`409`) and reject a past or timezone-naive event date (`422`). Return the updated event (`200`). Unknown ID: `404`.

### DELETE `/events/{event_id}`
Admin only. Delete only if there are no booking records. If booking history exists return `409 EVENT_HAS_BOOKINGS`. Success `204 No Content`. Unknown ID: `404`.

## 3. Bookings

### POST `/events/{event_id}/book`
Authenticated user/admin.
Request:
```json
{
  "tickets": 2
}
```
Success: `201 Created`
```json
{
  "id": 101,
  "event_id": 1,
  "event_name": "Summer Music Night",
  "tickets": 2,
  "unit_price": "1500.00",
  "total_price": "3000.00",
  "booked_at": "2026-12-11T10:30:00Z",
  "status": "confirmed"
}
```
Validation and business errors:
- `404` event not found
- `409` event started / insufficient seats (use stable error codes)
- `422` tickets not an integer >= 1
- No inventory change on failure

### POST `/events/{event_id}/add-seats`
Admin only.
Request:
```json
{
  "seats": 50
}
```
Success `200 OK` with updated event. Require integer >= 1. Unknown event `404`.
The inventory update is an atomic database increment; concurrent additions must not overwrite one another.

### GET `/bookings/me`
Authenticated.
Return only current user's bookings, newest first. Include event summary, ticket quantity, unit and total price snapshots, booking time, and status. Never accept a user ID from the client to select another user's bookings.

### POST `/bookings/{booking_id}/cancel`
Authenticated booking owner only.
Success `200 OK` with cancelled booking and updated available seats (or a clear cancellation response).
Errors:
- `404` booking not found
- `403` booking belongs to another user (alternatively use `404` to avoid disclosing existence; choose consistently and test)
- `409` event has started
- `409` booking already cancelled
Cancellation must restore seats exactly once.

## 4. Common status codes
| Status | Meaning |
|---|---|
| 200 | Successful read/update/action |
| 201 | Resource created |
| 204 | Successful delete with no body |
| 401 | Missing/invalid/expired authentication |
| 403 | Authenticated but not authorized |
| 404 | Resource not found |
| 409 | Business conflict (duplicate code, insufficient seats, already cancelled) |
| 422 | Request validation failed; `detail` identifies the invalid field and reason, with code `VALIDATION_ERROR` |
| 500 | Unexpected server error; do not expose stack traces |

## 5. API contract requirements
- Define Pydantic request and response schemas.
- Never return password hashes.
- Never trust client-supplied user IDs, role, booking total, or available-seat result.
- Calculate booking total on the server using current event price.
- Document all endpoint behavior in FastAPI OpenAPI.
- Keep error response format and error codes consistent.
- Validation errors use `{ "detail": "<field>: <reason>", "code": "VALIDATION_ERROR" }`; unexpected server errors do not expose stack traces or request values.
- Use decimal strings for money in JSON to avoid ambiguous floating-point representation.
