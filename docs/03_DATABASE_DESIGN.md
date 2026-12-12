# Database Design
## SQLite + SQLAlchemy 2.x

## 1. Entity relationship diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : makes
    EVENTS ||--o{ BOOKINGS : receives

    USERS {
        integer id PK
        string name
        string email UK
        string password_hash
        string role
        datetime created_at
    }
    EVENTS {
        integer id PK
        string event_code UK
        string name
        string venue
        string category
        datetime date_time
        integer ticket_price_paise
        integer seats_available
        datetime created_at
        datetime updated_at
    }
    BOOKINGS {
        integer id PK
        integer user_id FK
        integer event_id FK
        integer tickets
        integer unit_price_paise
        integer total_price_paise
        datetime booked_at
        string status
    }
```

## 2. Tables

### users
| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| name | String | Required, trimmed, sensible length |
| email | String | Required, unique, normalized lowercase |
| password_hash | String | Required; never expose in response |
| role | String | Required; `user` or `admin`; default `user` |
| created_at | DateTime UTC | Required |

### events
| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| event_code | String | Required, unique, normalized |
| name | String | Required |
| venue | String | Required |
| category | String | Required |
| date_time | DateTime UTC | Required |
| ticket_price_paise | Integer | Required, >= 0 |
| seats_available | Integer | Required, >= 0 |
| created_at | DateTime UTC | Required |
| updated_at | DateTime UTC | Required |

### bookings
| Column | Type | Constraints |
|---|---|---|
| id | Integer | Primary key |
| user_id | Integer | FK users.id, required |
| event_id | Integer | FK events.id, required |
| tickets | Integer | Required, >= 1 |
| unit_price_paise | Integer | Required, >= 0; immutable price snapshot |
| total_price_paise | Integer | Required, >= 0 |
| booked_at | DateTime UTC | Required |
| status | String | Required; `confirmed` or `cancelled` |

## 3. Relationships
- One user has many bookings.
- One event has many bookings.
- Each booking belongs to exactly one user and one event.
- Use foreign keys with appropriate delete behavior. Do not cascade-delete booking history when deleting a user or event.

## 4. Constraints and indexes
- Unique index on normalized `users.email`.
- Unique index on `events.event_code`.
- Index `events.date_time` for upcoming-event queries.
- Index `events.category`.
- Index `bookings.user_id` and `bookings.booked_at`.
- Check constraints for `seats_available >= 0`, `tickets >= 1`, and non-negative price values.
- Enable SQLite foreign-key enforcement on every connection.
- Event create/update schemas require a timezone-aware future `date_time`. The ordinary event-update schema does not accept inventory changes; the dedicated add-seats operation performs a database-side increment.

## 5. Money representation
Store money as integer paise:
- ₹1,500 = 150000 paise.
- `unit_price_paise` captures ticket price when booked.
- `total_price_paise = unit_price_paise * tickets`.
- Convert to/from rupee decimal strings/numbers at the API boundary consistently.
- Do not use floating-point arithmetic for totals.

## 6. Inventory semantics
`events.seats_available` means currently available seats. Booking subtracts the requested quantity. Cancellation adds the original booking quantity back exactly once. Adding seats adds the supplied quantity.

No `total_capacity` column is required by the assessment.

## 7. Seed/admin bootstrap
Provide a safe CLI command such as `python -m app.cli create-admin --email ...` that prompts for a password securely, hashes it, and creates or promotes the account. Do not seed a publicly known default admin password. Document the command.

## 8. Migration strategy
For a small SQLite kata, SQLAlchemy metadata creation may be used initially, but use Alembic if schema migrations are introduced. Do not silently mutate an existing production schema. Document the actual approach.
