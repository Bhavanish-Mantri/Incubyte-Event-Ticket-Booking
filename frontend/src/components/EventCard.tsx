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
    <article className="event-card" aria-label={`${event.name} at ${event.venue}`}>
      <div className="event-card-art" aria-hidden="true">
        <span className="art-orbit orbit-one" />
        <span className="art-orbit orbit-two" />
        <span className="art-label">{event.category}</span>
        <span className="art-date">{eventDate(event.date_time)}</span>
      </div>
      <div className="event-card-content">
        <div className="event-card-heading">
          <div>
            <p className="eyebrow">{event.event_code}</p>
            <h2>{event.name}</h2>
          </div>
          <span className="price-tag">{formatRupees(event.ticket_price)}</span>
        </div>
        <p className="event-venue">
          <span aria-hidden="true">⌖</span> {event.venue}
        </p>
        <div className="event-card-footer">
          <span className={soldOut ? 'seat-count sold-out' : 'seat-count'}>
            {soldOut ? 'Sold out' : `${event.seats_available} seats available`}
          </span>
          <Link className="text-link" to={`/events/${event.id}`}>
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
