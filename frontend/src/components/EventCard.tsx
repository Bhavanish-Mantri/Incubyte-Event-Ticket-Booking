import { Link } from 'react-router-dom'

import { formatRupees } from '../services/currency'
import { eventHasStarted } from '../services/time'
import type { EventSummary } from '../types/api'

function eventDate(dateTime: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(dateTime))
}

export function EventCard({ event }: { event: EventSummary }) {
  const soldOut = event.seats_available === 0
  const started = eventHasStarted(event.date_time)

  return (
    <article
      className="event-card group overflow-hidden rounded-[15px] border border-[#e7e9e3] bg-white shadow-[0_8px_24px_rgb(34_47_39_/_4%)] transition-[box-shadow,transform] duration-150 hover:-translate-y-0.5 hover:shadow-[0_18px_48px_rgb(34_47_39_/_8%)]"
      aria-label={`${event.name} at ${event.venue}`}
    >
      <div className="event-card-art" aria-hidden="true">
        <span className="art-orbit orbit-one" />
        <span className="art-orbit orbit-two" />
        <span className="art-label">{event.category}</span>
        <span className="art-date">{eventDate(event.date_time)}</span>
      </div>
      <div className="p-[18px]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="eyebrow mb-1 text-[0.62rem]">{event.event_code}</p>
            <h2 className="m-0 font-serif text-[1.25rem] font-medium leading-[1.2] tracking-[-0.025em] text-ink">{event.name}</h2>
          </div>
          <span className="shrink-0 text-[0.9rem] font-extrabold text-gather">{formatRupees(event.ticket_price)}</span>
        </div>
        <p className="my-[13px] mb-[17px] text-[0.82rem] text-muted">
          <span className="mr-1 text-gather" aria-hidden="true">⌖</span> {event.venue}
        </p>
        <div className="flex items-center justify-between border-t border-[#eef0eb] pt-[13px]">
          <span className={`text-xs ${soldOut ? 'text-[#a64f3c]' : 'text-[#5b685d]'}`}>
            {soldOut ? 'Sold out' : `${event.seats_available} seats available`}
          </span>
          <Link className="text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to={`/events/${event.id}`}>
            View details <span aria-hidden="true">↗</span>
          </Link>
        </div>
        {soldOut || started ? (
          <button className="button button-booking" type="button" disabled>
            {soldOut ? 'Sold out' : 'Event has started'}
          </button>
        ) : (
          <Link className="button button-primary button-booking" to={`/events/${event.id}`}>
            Book tickets
          </Link>
        )}
      </div>
    </article>
  )
}
