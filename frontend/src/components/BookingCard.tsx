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
  const styles =
    status === 'confirmed'
      ? 'bg-[#e8f3e8] text-[#2e6940]'
      : 'bg-[#f2eeee] text-[#6d6262]'
  return <span className={`whitespace-nowrap rounded-full px-[11px] py-1.5 text-[0.74rem] font-bold ${styles}`}>{label}</span>
}

export function BookingCard({ booking }: { booking: BookingSummary }) {
  return (
    <article
      className="flex flex-col gap-3 rounded-[15px] border border-line bg-white p-6 shadow-[0_12px_32px_rgb(34_47_39_/_5%)] max-[680px]:p-[18px]"
      aria-label={`${booking.event_name} booking`}
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="eyebrow mb-2">Booking #{booking.id}</p>
          <h2 className="m-0 font-serif text-[1.55rem] font-normal text-ink">{booking.event_name}</h2>
          <p className="booking-meta">
            {booking.event_venue} · {formatBookingDateTime(booking.event_date_time)}
          </p>
        </div>
        <BookingStatusBadge status={booking.status} />
      </div>
      <div className="my-[18px] flex flex-wrap items-start justify-between gap-4 border-y border-line py-3.5 text-[0.85rem] text-[#566157]">
        <span>{booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</span>
        <span>{formatRupees(booking.unit_price)} per ticket</span>
        <span className="font-bold text-gather-dark">{formatRupees(booking.total_price)}</span>
      </div>
      <p className="booking-meta">Booked on {formatBookingDateTime(booking.booked_at)}</p>
      <Link className="text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to={`/bookings/${booking.id}`}>
        View booking
      </Link>
    </article>
  )
}
