# Product Requirements Document (PRD)
## Event Ticket Booking System

**Version:** 1.0  
**Product type:** Full-stack web application / assessment kata  
**Source:** Incubyte TDD Kata assessment PDF

## 1. Product summary
Build a responsive, single-page event ticket booking application. Authenticated users can discover upcoming events, search/filter them, book one or more tickets, view their booking history, and cancel eligible bookings. Administrators can create, update, and delete events and add seats.

The backend is the source of truth for authentication, authorization, event data, ticket inventory, booking totals, and cancellation rules.

## 2. Objectives
1. Deliver a working RESTful backend connected to a persistent database.
2. Implement secure registration, login, JWT authentication, and role-based authorization.
3. Enforce every assessment business rule consistently on the server.
4. Deliver a polished, responsive React SPA for user and admin workflows.
5. Demonstrate Test-Driven Development with meaningful automated tests and visible Git history.
6. Provide complete setup documentation, screenshots, a real test report, and complete AI chat history.

## 3. User roles and permissions

### Visitor (unauthenticated)
- Register an account.
- Log in.
- Cannot access protected event or booking endpoints.

### Registered user
- View upcoming events.
- Search/filter events.
- Book tickets for an eligible upcoming event.
- View their own bookings.
- Cancel their own confirmed booking before the event starts.
- Cannot create, edit, delete events or add seats.
- Cannot view or cancel another user's booking.

### Administrator
- All registered-user capabilities.
- Create events.
- Update events.
- Delete events, subject to booking-history protection.
- Add seats to an event.
- Admin privileges must be enforced by backend authorization, not merely by hiding frontend controls.

## 4. Functional requirements

### FR-01 Registration
- Accept name, email, and password.
- Validate required fields and email format.
- Enforce unique email (case-insensitive recommended).
- Hash password using a modern password hashing algorithm (Argon2).
- Never return password hash in API responses.

### FR-02 Login
- Accept email and password.
- Verify password hash.
- Return a signed JWT access token and safe user profile.
- Invalid credentials return a generic authentication error.
- Token must have an expiration time configured through environment settings.

### FR-03 Event creation (admin)
Each event contains:
- Unique ID
- Unique event code
- Name
- Venue
- Category (examples: concert, conference, sports, theatre)
- Date and time
- Ticket price
- Seats available

Validate required values, non-negative price, valid date/time, and non-negative integer seats. Event code must be unique.

### FR-04 List upcoming events
- Authenticated users can list upcoming events.
- Exclude events whose `date_time` is earlier than the current server time.
- Return stable ordering by event date/time, then ID.
- Support pagination or a bounded result size to avoid unbounded responses.

### FR-05 Search and filter events
Support combinations of:
- Name (partial, case-insensitive match)
- Venue (partial, case-insensitive match)
- Category
- Date range (`from` and `to`)
- Ticket price range (`min_price` and `max_price`)
Only upcoming events are returned by the standard search endpoint. Validate that range lower bounds do not exceed upper bounds.

### FR-06 Update event (admin)
- Update permitted event fields.
- Validate all supplied values.
- Reject event-code collisions with another event.
- Partial update semantics are recommended using PATCH, but the assessment explicitly lists PUT. Implement the required `PUT /api/events/{id}` and document whether the request is full replacement or partial update. Recommended: full update schema with all editable fields required.
- Do not silently overwrite existing booking totals; bookings retain price snapshot.

### FR-07 Delete event (admin)
- Delete event only when it has no booking history.
- If booking records exist, return a clear conflict response.
- Return not found for unknown event IDs.

### FR-08 Book tickets
- Authenticated user submits a whole-number ticket quantity of at least 1.
- Event must exist and must not have started.
- Requested quantity must not exceed current available seats.
- On success, create a booking containing user, event, quantity, price snapshot, total price, booking timestamp, and `confirmed` status.
- Decrease event seats by exactly the requested quantity.
- Seat update and booking insert must be atomic.
- Concurrent booking requests must not oversell inventory.

### FR-09 Add seats (admin)
- Admin submits a whole-number quantity of at least 1.
- Increase the event's available seats by that quantity.
- Return updated event details.
- Reject invalid quantities and unknown event IDs.

### FR-10 View my bookings
- Return only the authenticated user's bookings.
- Include event summary, ticket count, total price, booking timestamp, and status.
- Use a stable ordering (newest first).
- Cancelled bookings remain visible in history.

### FR-11 Cancel booking
- Only the booking owner can cancel.
- Event must not have started.
- Booking must currently be `confirmed`.
- Mark it `cancelled`; do not delete the booking.
- Restore exactly the booking's ticket quantity to event seats.
- Cancellation and seat restoration must be atomic.
- A second cancellation attempt must fail without changing seats.

## 5. Business rules (must be enforced server-side)
1. Event codes are unique. Duplicate create/update requests are rejected.
2. Ticket quantity must be an integer >= 1.
3. Quantity cannot exceed available seats.
4. Invalid booking requests must not change available seats.
5. Events in the past cannot be booked.
6. Each successful booking stores user, event, ticket quantity, total price, booking time, and status (`confirmed` or `cancelled`).
7. Total price is the event ticket price at booking time multiplied by ticket quantity.
8. Changing an event's price later must not alter historical booking totals.
9. Only the booking owner can cancel.
10. Cancellation is allowed only before event start.
11. A booking cannot be cancelled twice.
12. Cancellation restores seats exactly once.

## 6. Non-functional requirements
- Security: password hashing, JWT verification, role checks, input validation, safe error responses, CORS restricted to configured frontend origin.
- Integrity: database constraints and atomic transactions for booking/cancellation.
- Maintainability: separation of routers, schemas, services, models, and dependencies.
- Testability: business logic testable independently; automated API and component tests.
- Usability: responsive layouts, loading states, empty states, validation feedback, and clear success/error messages.
- Accessibility: semantic HTML, labels for form controls, keyboard-operable controls, visible focus states, sufficient contrast.
- Reliability: no fake success messages; errors surfaced clearly.
- Documentation: local setup, environment variables, API usage, screenshots, test commands, AI usage disclosure.

## 7. Out of scope
Unless separately requested, do not implement:
- Payment gateway or payment collection
- Seat map / seat selection by row and number
- QR code tickets
- Email/SMS notifications
- Refund processing
- Social login
- Reviews, ratings, comments, coupons, waitlists
- Multi-tenant organizations
- Mobile native application

## 8. Success criteria
- All mandatory API endpoints work.
- All business rules are covered by tests.
- No unauthorized admin operation succeeds.
- Users cannot view or cancel other users' bookings.
- Concurrent booking cannot oversell seats.
- Frontend completes registration/login, event discovery, booking, booking history, and cancellation flows.
- Admin can manage events and add seats.
- README and required submission artifacts are complete and truthful.
