import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { ErrorState, LoadingState } from '../components/Feedback'
import { formatPaise, formatRupees, rupeesToPaise } from '../services/currency'
import { ApiError, api } from '../services/api'
import { eventHasStarted } from '../services/time'
import type { FormEvent } from 'react'
import type { BookingSummary, EventSummary } from '../types/api'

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
  const [bookingOpen, setBookingOpen] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState('')
  const [booking, setBooking] = useState<BookingSummary | null>(null)
  const [inventoryWarning, setInventoryWarning] = useState('')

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

  async function submitBooking(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    if (!event) return
    const tickets = Number(quantity)
    if (!Number.isSafeInteger(tickets) || tickets < 1 || tickets > event.seats_available) {
      setBookingError(`Choose between 1 and ${event.seats_available} tickets.`)
      return
    }

    setBookingError('')
    setInventoryWarning('')
    setBookingLoading(true)
    try {
      const result = await api.bookEvent(event.id, tickets)
      setBooking(result)
      setBookingOpen(false)
      try {
        setEvent(await api.getEvent(String(event.id)))
      } catch (refreshError) {
        setInventoryWarning(
          refreshError instanceof Error
            ? `Booking confirmed, but inventory could not be refreshed: ${refreshError.message}`
            : 'Booking confirmed, but inventory could not be refreshed.',
        )
      }
    } catch (requestError) {
      setBookingError(
        requestError instanceof Error
          ? requestError.message
          : 'Your booking could not be completed. Please try again.',
      )
      if (requestError instanceof ApiError && requestError.code === 'INSUFFICIENT_SEATS') {
        try {
          setEvent(await api.getEvent(String(event.id)))
        } catch (refreshError) {
          setInventoryWarning(
            refreshError instanceof Error
              ? `Latest availability could not be loaded: ${refreshError.message}`
              : 'Latest availability could not be loaded.',
          )
        }
      }
    } finally {
      setBookingLoading(false)
    }
  }

  const started = event ? eventHasStarted(event.date_time) : false
  const ticketPricePaise = event ? rupeesToPaise(event.ticket_price) : null
  const ticketCount = /^\d+$/.test(quantity) ? Number(quantity) : 0
  const quantityIsValid =
    Number.isSafeInteger(ticketCount) &&
    ticketCount >= 1 &&
    !!event &&
    ticketCount <= event.seats_available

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
                <strong>{formatRupees(event.ticket_price)}</strong>
                <p className="muted-copy">
                  {event.seats_available === 0
                    ? 'No seats currently available'
                    : `${event.seats_available} seats available`}
                </p>
              </div>
              {!booking && (
                <button
                  className="button button-primary"
                  disabled={started || event.seats_available === 0 || ticketPricePaise === null}
                  onClick={() => {
                    setBookingError('')
                    setBookingOpen((open) => !open)
                  }}
                  type="button"
                >
                  {started
                    ? 'Event has started'
                    : event.seats_available === 0
                      ? 'Sold out'
                      : bookingOpen
                        ? 'Close booking'
                        : 'Book tickets'}
                </button>
              )}
            </div>
            {bookingError && <p className="form-alert" role="alert">{bookingError}</p>}
            {inventoryWarning && <p className="notice-banner" role="status">{inventoryWarning}</p>}
            {bookingOpen && !booking && ticketPricePaise !== null && (
              <form className="booking-form" onSubmit={submitBooking}>
                <div className="booking-form-heading">
                  <div>
                    <p className="eyebrow">Reserve your place</p>
                    <h2>Choose your tickets</h2>
                  </div>
                  <p>{event.seats_available} seats available</p>
                </div>
                <label className="field booking-quantity">
                  <span>Number of tickets</span>
                  <input
                    type="number"
                    min="1"
                    max={event.seats_available}
                    step="1"
                    value={quantity}
                    onChange={(changeEvent) => setQuantity(changeEvent.target.value)}
                    required
                  />
                </label>
                <div className="booking-total">
                  <span>Ticket price: {formatPaise(ticketPricePaise)}</span>
                  <strong>
                    Total:{' '}
                    {formatPaise(ticketPricePaise * BigInt(quantityIsValid ? ticketCount : 0))}
                  </strong>
                </div>
                <button
                  className="button button-primary"
                  disabled={!quantityIsValid || bookingLoading}
                  type="submit"
                >
                  {bookingLoading ? 'Booking…' : 'Confirm booking'}
                </button>
              </form>
            )}
            {booking && (
              <section className="booking-confirmation" role="status" aria-live="polite">
                <p className="eyebrow">You’re all set</p>
                <h2>Booking confirmed</h2>
                <p>Booking #{booking.id} · {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</p>
                <p>
                  {formatRupees(booking.unit_price)} per ticket ·{' '}
                  <strong>{formatRupees(booking.total_price)}</strong> total
                </p>
                <Link className="text-link" to="/bookings">
                  View my bookings
                </Link>
              </section>
            )}
          </div>
        </article>
      )}
    </div>
  )
}
