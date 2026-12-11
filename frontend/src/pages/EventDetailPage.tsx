import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import type { EventSummary } from '../types/api'

function formatEventDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function formatEventTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(new Date(value))
}

export function EventDetailPage({ eventId }: { eventId: string }) {
  const [event, setEvent] = useState<EventSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    api
      .getEvent(eventId)
      .then((result) => {
        if (active) {
          setEvent(result)
          setError('')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError && requestError.status === 404
            ? 'This event could not be found.'
            : requestError instanceof Error
              ? requestError.message
              : 'Event details could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [eventId, reloadKey])

  function retryLoading() {
    setError('')
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="page-wrap detail-page">
      <Link className="back-link" to="/events">← Back to events</Link>
      {loading && <LoadingState label="Loading event details…" />}
      {!loading && error && (
        <ErrorState message={error} onRetry={retryLoading} />
      )}
      {!loading && !error && event && (
        <article className="event-detail">
          <div className="detail-art" aria-hidden="true">
            <span className="detail-art-orbit" />
            <span className="detail-art-label">{event.category}</span>
          </div>
          <div className="detail-body">
            <p className="eyebrow">{event.event_code} · {event.category}</p>
            <h1>{event.name}</h1>
            {event.description && <p className="detail-description">{event.description}</p>}
            <div className="detail-info-grid">
              <div className="detail-info">
                <span className="info-icon" aria-hidden="true">◷</span>
                <div>
                  <p className="info-label">Date and time</p>
                  <p>{formatEventDate(event.date_time)}</p>
                  <p className="muted-copy">{formatEventTime(event.date_time)}</p>
                </div>
              </div>
              <div className="detail-info">
                <span className="info-icon" aria-hidden="true">⌖</span>
                <div>
                  <p className="info-label">Location</p>
                  <p>{event.venue}</p>
                </div>
              </div>
            </div>
            <div className="detail-purchase">
              <div>
                <p className="info-label">Ticket price</p>
                <strong>₹{event.ticket_price}</strong>
                <p className="muted-copy">
                  {event.seats_available === 0
                    ? 'No seats currently available'
                    : `${event.seats_available} seats available`}
                </p>
              </div>
              <button className="button button-primary" disabled type="button">
                Booking opens in the next phase
              </button>
            </div>
          </div>
        </article>
      )}
    </div>
  )
}
