# Frontend UX Specification
## React + Vite + TypeScript + Tailwind CSS

## 1. Product experience
Build a polished, responsive event booking SPA. Prioritize clarity, quick event discovery, trustworthy booking feedback, and a distinct admin workflow. Use a consistent design system; do not imitate a specific commercial ticketing brand.

Suggested visual direction:
- Modern event platform
- Dark navy/charcoal or clean light theme; choose one coherent theme
- Strong event imagery where useful, but do not let images obscure event information
- Clear typography, generous spacing, responsive cards
- Accessible contrast, visible focus states, semantic controls

## 2. Navigation
Authenticated user:
- Events
- My Bookings
- Profile/menu
- Logout

Admin:
- Events
- My Bookings
- Manage Events
- Add Event
- Logout

Unauthenticated:
- Login
- Register

## 3. Required screens

### A. Registration
Fields: name, email, password, confirm password (frontend-only confirmation).
- Inline validation.
- Loading state on submit.
- Duplicate email and server errors shown clearly.
- Link to login.

### B. Login
Fields: email, password.
- Loading state.
- Generic invalid-credentials message.
- On success, store access token using a considered approach and route to events.
- Never log tokens to console.

### C. Events dashboard
- Heading and concise introduction.
- Search by event name and venue.
- Filters for category, date range and price range.
- Event cards display name, category, venue, date/time, ticket price, and available seats.
- Pagination or load-more if needed.
- Empty state when no upcoming events or no search matches.
- Loading skeleton/state and error/retry state.
- Book action disabled when sold out or event has started.
- Refresh event data after successful booking/cancellation/add-seat operation.

### D. Booking interaction
- Open a modal/dialog or dedicated booking panel from an event card.
- Show event summary, price per ticket, available seats.
- Quantity selector enforces integer >= 1 and <= available seats.
- Display calculated total, but backend remains authoritative.
- Confirm action disables while request is in progress.
- On success, show booking reference/confirmation and refresh event inventory.
- On error, display backend message and preserve sensible form state.

### E. My Bookings
- List only current user's bookings.
- Show event, venue/date, ticket count, unit price snapshot, total price, booking timestamp and status.
- Confirmed eligible booking has Cancel action.
- Cancelled bookings show status and no cancel action.
- Started events cannot be cancelled.
- Confirmation dialog before cancellation.
- Empty state if no bookings.

### F. Admin event management
- Admin-only navigation and routes.
- Event list with create, edit and delete actions.
- Add Event form: event code, name, venue, category, date/time, ticket price, seats available.
- Edit Event form with validation.
- Add Seats action with positive integer input.
- Confirm destructive deletion.
- If event has booking history, show API conflict clearly.
- Backend remains authoritative for all role checks.

## 4. Shared components
- `AppLayout`, `Navbar`, `ProtectedRoute`, `AdminRoute`
- `EventCard`, `EventGrid`, `EventFilters`
- `BookingDialog`
- `BookingCard`, `BookingStatusBadge`
- `EventForm`, `AddSeatsDialog`
- `FormField`, `Button`, `Input`, `Select`
- `LoadingState`, `ErrorState`, `EmptyState`, `ConfirmDialog`
- Toast/alert component

## 5. UI states that must be implemented
- Initial loading
- Empty list
- Search returns no results
- API/network error
- Invalid form input
- Submitting
- Successful registration/login
- Successful booking
- Insufficient seats (including race condition)
- Sold-out event
- Past/started event
- Successful cancellation
- Already-cancelled booking
- Unauthorized session / expired token
- Admin-only page access denied

## 6. Frontend engineering rules
- Use TypeScript types for API request/response models.
- Centralize API calls in `services/api.ts` or equivalent.
- Attach bearer token centrally.
- Do not duplicate business rules as the only enforcement; backend validates every action.
- Avoid hard-coded fake event data in production UI. Use an optional documented development seed command instead.
- Keep components reasonably small and reusable.
- No nonfunctional buttons or dead links.
- Add accessible labels and keyboard support to dialogs/forms.
- Responsive behavior must work on mobile, tablet and desktop.

## 7. Frontend acceptance walkthrough
1. Register a normal user.
2. Log in.
3. Browse upcoming events.
4. Search by name and filter by category/price/date.
5. Book two tickets.
6. Confirm available seats decrease.
7. Open My Bookings and verify price and status.
8. Cancel the booking before event start.
9. Confirm status changes and seats are restored.
10. Log in as admin and create/update/add seats/delete an event without booking history.
11. Confirm a normal user cannot access admin operations.
