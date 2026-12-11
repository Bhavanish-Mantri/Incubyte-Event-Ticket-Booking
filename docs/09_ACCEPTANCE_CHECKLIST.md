# Acceptance Checklist

Use this checklist before declaring the assessment complete.

## Backend
- [ ] FastAPI application starts.
- [ ] Persistent SQLite database is used (not in-memory for the application).
- [ ] User registration works.
- [ ] Passwords are securely hashed.
- [ ] Login returns a valid expiring JWT.
- [ ] Protected endpoints reject missing/invalid tokens.
- [ ] Admin endpoints reject normal users.
- [ ] Event codes are unique on create and update.
- [ ] Upcoming events list works.
- [ ] Search by name works.
- [ ] Search by venue works.
- [ ] Filter by category works.
- [ ] Filter by date range works.
- [ ] Filter by price range works.
- [ ] Admin can create/update/delete eligible events.
- [ ] Admin can add seats.
- [ ] User can book integer quantity >= 1.
- [ ] Booking cannot exceed seats available.
- [ ] Past/started event cannot be booked.
- [ ] Failed booking does not mutate inventory.
- [ ] Booking record stores user, event, tickets, price snapshot, total, timestamp and status.
- [ ] Historical booking total does not change if event price changes.
- [ ] Users can view only their own bookings.
- [ ] Only booking owner can cancel.
- [ ] Cancellation only before event start.
- [ ] Double cancellation is rejected.
- [ ] Cancellation restores seats exactly once.
- [ ] Booking/cancellation use atomic transactions.
- [ ] API errors are consistent and useful.

## Frontend
- [ ] Registration and login forms work.
- [ ] Upcoming event dashboard works.
- [ ] Search and filters work.
- [ ] Book button disabled for sold-out/started events.
- [ ] User can choose ticket quantity and see total.
- [ ] Booking confirmation and errors are clear.
- [ ] My Bookings displays only current user's bookings.
- [ ] Eligible booking cancellation works.
- [ ] Admin can create/update/delete events and add seats.
- [ ] Non-admin cannot access admin UI.
- [ ] Loading, empty and error states exist.
- [ ] Responsive on mobile, tablet and desktop.
- [ ] No fake data or nonfunctional controls in final build.

## Testing and engineering process
- [ ] Tests were written before implementation for core backend behaviors.
- [ ] Red-Green-Refactor progression is visible in development history.
- [ ] Backend unit/API tests pass.
- [ ] Frontend tests pass.
- [ ] Booking inventory and cancellation edge cases tested.
- [ ] Git commits are frequent and descriptive.
- [ ] AI co-author trailers included on AI-assisted commits.
- [ ] Code is organized and maintainable.

## Submission
- [ ] Fresh repository; first commit after assessment receipt.
- [ ] README includes setup/run instructions for both applications.
- [ ] README contains exact `My AI Usage` heading.
- [ ] Genuine screenshots included.
- [ ] Actual test report included.
- [ ] Complete unedited AI history exports in `prompts/`.
- [ ] No secrets or credentials committed.
- [ ] Public GitHub URL works OR Git bundle verifies.
- [ ] Optional deployed app tested end-to-end.
