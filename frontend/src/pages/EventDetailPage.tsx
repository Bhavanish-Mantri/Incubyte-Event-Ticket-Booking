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
    <div className="mx-auto w-[calc(100%-48px)] max-w-[980px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <Link className="mb-5 inline-block text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to="/events">
        ← Back to events
      </Link>
      {loading && <LoadingState label="Loading event details…" />}
      {!loading && error && (
        <ErrorState message={error} onRetry={retryLoading} />
      )}
      {!loading && !error && event && (
        <article className="overflow-hidden rounded-[18px] border border-line bg-white shadow-[0_18px_48px_rgb(34_47_39_/_8%)]">
          <div className="detail-art" aria-hidden="true">
            <span className="detail-art-orbit" />
            <span className="detail-art-label">{event.category}</span>
          </div>
          <div className="p-[35px_40px_40px] max-[680px]:px-[22px] max-[680px]:py-[26px]">
            <p className="eyebrow">{event.event_code} · {event.category}</p>
            <h1 className="m-0 font-serif text-[clamp(2.3rem,5vw,3.8rem)] font-normal leading-[1.04] tracking-[-0.06em] text-ink">
              {event.name}
            </h1>
            <div className="mt-8 grid grid-cols-2 gap-5 border-y border-line py-6 max-[680px]:grid-cols-1">
              <div className="flex items-start gap-[13px]">
                <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-mint text-[1.1rem] text-gather" aria-hidden="true">◷</span>
                <div>
                  <p className="mb-1 text-[0.73rem] font-semibold text-muted">Date and time</p>
                  <p className="m-0 text-[0.87rem] leading-[1.55] text-ink">{formatEventDate(event.date_time)}</p>
                  <p className="m-0 text-[0.87rem] leading-[1.55] text-muted">{formatEventTime(event.date_time)}</p>
                </div>
              </div>
              <div className="flex items-start gap-[13px]">
                <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-mint text-[1.1rem] text-gather" aria-hidden="true">⌖</span>
                <div>
                  <p className="mb-1 text-[0.73rem] font-semibold text-muted">Location</p>
                  <p className="m-0 text-[0.87rem] leading-[1.55] text-ink">{event.venue}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between gap-5 pt-[25px] max-[680px]:items-stretch max-[680px]:flex-col">
              <div>
                <p className="mb-1 text-[0.73rem] font-semibold text-muted">Ticket price</p>
                <strong className="text-2xl text-gather">{formatRupees(event.ticket_price)}</strong>
                <p className="mt-[5px] text-[0.8rem] text-muted">
                  {event.seats_available === 0
                    ? 'No seats currently available'
                    : `${event.seats_available} seats available`}
                </p>
              </div>
              {!booking && (
                <button
                  className="button button-primary max-[680px]:w-full"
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
            {bookingError && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{bookingError}</p>}
            {inventoryWarning && <p className="mb-4 rounded-[9px] border border-[#cfe0d1] bg-[#edf6ee] px-[13px] py-[11px] text-[0.82rem] text-[#315d3b]" role="status">{inventoryWarning}</p>}
            {bookingOpen && !booking && ticketPricePaise !== null && (
              <form className="mt-7 grid grid-cols-[minmax(160px,0.8fr)_minmax(160px,1fr)] items-end gap-x-6 gap-y-4 rounded-[14px] border border-line bg-[#fbfcf9] p-[22px] max-[680px]:grid-cols-1 max-[680px]:p-[17px]" onSubmit={submitBooking}>
                <div className="col-span-full flex items-center justify-between gap-[18px] max-[680px]:items-start max-[680px]:flex-col max-[680px]:gap-0">
                  <div>
                    <p className="eyebrow">Reserve your place</p>
                    <h2 className="m-0 font-serif text-[1.55rem] font-normal text-ink">Choose your tickets</h2>
                  </div>
                  <p className="text-[0.8rem] text-muted">{event.seats_available} seats available</p>
                </div>
                <label className="field max-w-[220px] max-[680px]:max-w-none">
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
                <div className="flex flex-col gap-[5px] text-[0.8rem] text-muted">
                  <span>Ticket price: {formatPaise(ticketPricePaise)}</span>
                  <strong className="text-[1.1rem] text-gather-dark">
                    Total:{' '}
                    {formatPaise(ticketPricePaise * BigInt(quantityIsValid ? ticketCount : 0))}
                  </strong>
                </div>
                <button
                  className="button button-primary col-span-full justify-self-start max-[680px]:w-full"
                  disabled={!quantityIsValid || bookingLoading}
                  type="submit"
                >
                  {bookingLoading ? 'Booking…' : 'Confirm booking'}
                </button>
              </form>
            )}
            {booking && (
              <section className="mt-7 rounded-[14px] border border-[#cfe0d1] bg-[#f3f8f2] p-[22px] max-[680px]:p-[17px]" role="status" aria-live="polite">
                <p className="eyebrow">You’re all set</p>
                <h2 className="m-0 font-serif text-[1.55rem] font-normal text-ink">Booking confirmed</h2>
                <p>Booking #{booking.id} · {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}</p>
                <p>
                  {formatRupees(booking.unit_price)} per ticket ·{' '}
                  <strong>{formatRupees(booking.total_price)}</strong> total
                </p>
                <Link className="mt-1 inline-block text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to="/bookings">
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
