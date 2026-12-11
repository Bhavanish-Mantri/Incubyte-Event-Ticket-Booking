import { Link } from 'react-router-dom'

import { formatRupees } from '../services/currency'
import type { BookingSummary } from '../types/api'

function formatBookingDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function BookingStatusBadge({ status }: { status: BookingSummary['status'] }) {
  const label = status === 'confirmed' ? 'Confirmed' : 'Cancelled'
  return <span className={`status-badge status-${status}`}>{label}</span>
}

export function BookingCard({ booking }: { booking: BookingSummary }) {
  return (
    <article
      className="booking-card"
      aria-label={`${booking.event_name} booking`}
    >
      <div className="booking-card-main">
        <div>
          <p className="eyebrow">Booking #{booking.id}</p>
          <h2>{booking.event_name}</h2>
          <p className="booking-meta">
            {booking.event_venue} · {formatBookingDateTime(booking.event_date_time)}
          </p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>
      <div className="booking-card-details">
        <span>{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</span>
        <span>{formatRupees(booking.unit_price)} per ticket</span>
        <span>{formatRupees(booking.total_price)}</span>
      </div>
      <p className="booking-meta">Booked on {formatBookingDateTime(booking.booked_at)}</p>
      <Link className="text-link" to={`/bookings/${booking.id}`}>
        View booking
      </Link>
    </article>
  )
}
