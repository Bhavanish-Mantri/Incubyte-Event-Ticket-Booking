import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { BookingStatusBadge } from '../components/BookingCard'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import { formatRupees } from '../services/currency'
import { eventHasStarted } from '../services/time'
import type { BookingSummary } from '../types/api'

export function BookingDetailPage({ bookingId }: { bookingId: string }) {
  const [booking, setBooking] = useState<BookingSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [cancelling, setCancelling] = useState(false)
  const [cancellationError, setCancellationError] = useState('')

  useEffect(() => {
    let active = true
    api
      .getBooking(bookingId)
      .then((result) => {
        if (active) {
          setBooking(result)
          setError('')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError || requestError instanceof Error
            ? requestError.message
            : 'Booking details could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [bookingId, reloadKey])

  function retryLoading() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function confirmCancellation() {
    if (!booking) return
    setCancelling(true)
    setCancellationError('')
    try {
      const updatedBooking = await api.cancelBooking(booking.id)
      setBooking(updatedBooking)
      setShowConfirmation(false)
    } catch (requestError) {
      setCancellationError(
        requestError instanceof Error
          ? requestError.message
          : 'This booking could not be cancelled. Please try again.',
      )
    } finally {
      setCancelling(false)
    }
  }

  const canCancel =
    booking?.status === 'confirmed' &&
    !eventHasStarted(booking.event_date_time)

  return (
    <div className="page-wrap detail-page">
      <Link className="back-link" to="/bookings">← Back to my bookings</Link>
      {loading && <LoadingState label="Loading booking details…" />}
      {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
      {!loading && !error && booking && (
        <article className="booking-detail">
          <div className="booking-detail-heading">
            <div>
              <p className="eyebrow">Your booking</p>
              <h1>Booking #{booking.id}</h1>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>
          <h2>{booking.event_name}</h2>
          <p className="booking-meta">{booking.event_venue}</p>
          <dl className="booking-detail-grid">
            <div><dt>Event date</dt><dd>{new Date(booking.event_date_time).toLocaleString()}</dd></div>
            <div><dt>Booked on</dt><dd>{new Date(booking.booked_at).toLocaleString()}</dd></div>
            <div><dt>Tickets</dt><dd>{booking.tickets}</dd></div>
            <div><dt>Price per ticket</dt><dd>{formatRupees(booking.unit_price)}</dd></div>
            <div><dt>Booking total</dt><dd>{formatRupees(booking.total_price)}</dd></div>
          </dl>
          {cancellationError && <p className="form-alert" role="alert">{cancellationError}</p>}
          {canCancel ? (
            <button
              className="button button-danger"
              onClick={() => setShowConfirmation(true)}
              type="button"
            >
              Cancel booking
            </button>
          ) : booking.status === 'confirmed' ? (
            <p className="muted-copy">Cancellation is unavailable after the event starts.</p>
          ) : null}
        </article>
      )}
      {showConfirmation && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`Cancel ${booking?.tickets} ticket${booking?.tickets === 1 ? '' : 's'} for ${booking?.event_name}?`}
          confirmLabel="Confirm cancellation"
          cancelLabel="Keep booking"
          busy={cancelling}
          onCancel={() => setShowConfirmation(false)}
          onConfirm={confirmCancellation}
        />
      )}
    </div>
  )
}
