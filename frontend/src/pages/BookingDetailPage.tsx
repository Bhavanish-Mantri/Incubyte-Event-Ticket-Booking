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
    <div className="mx-auto w-[calc(100%-48px)] max-w-[980px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <Link className="mb-5 inline-block text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to="/bookings">
        ← Back to my bookings
      </Link>
      {loading && <LoadingState label="Loading booking details…" />}
      {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
      {!loading && !error && booking && (
        <article className="rounded-[15px] border border-line bg-white p-6 shadow-[0_12px_32px_rgb(34_47_39_/_5%)] max-[680px]:p-[18px]">
          <div className="flex items-center justify-between gap-4 border-b border-line pb-[18px] max-[680px]:items-start max-[680px]:flex-col">
            <div>
              <p className="eyebrow">Your booking</p>
              <h1 className="m-0 font-serif text-[clamp(2rem,5vw,3rem)] font-normal text-ink">
                Booking #{booking.id}
              </h1>
            </div>
            <BookingStatusBadge status={booking.status} />
          </div>
          <h2 className="mt-6 font-serif text-[2rem] font-normal text-ink">{booking.event_name}</h2>
          <p className="text-[0.84rem] text-muted">{booking.event_venue}</p>
          <dl className="my-7 grid grid-cols-2 gap-[18px] max-[680px]:grid-cols-1 max-[680px]:gap-2.5">
            <div className="rounded-[10px] bg-[#f8f9f6] p-3.5">
              <dt className="text-xs text-muted">Event date</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{new Date(booking.event_date_time).toLocaleString()}</dd>
            </div>
            <div className="rounded-[10px] bg-[#f8f9f6] p-3.5">
              <dt className="text-xs text-muted">Booked on</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{new Date(booking.booked_at).toLocaleString()}</dd>
            </div>
            <div className="rounded-[10px] bg-[#f8f9f6] p-3.5">
              <dt className="text-xs text-muted">Tickets</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{booking.tickets}</dd>
            </div>
            <div className="rounded-[10px] bg-[#f8f9f6] p-3.5">
              <dt className="text-xs text-muted">Price per ticket</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{formatRupees(booking.unit_price)}</dd>
            </div>
            <div className="rounded-[10px] bg-[#f8f9f6] p-3.5">
              <dt className="text-xs text-muted">Booking total</dt>
              <dd className="mt-1.5 text-[0.9rem] font-semibold text-ink">{formatRupees(booking.total_price)}</dd>
            </div>
          </dl>
          {cancellationError && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{cancellationError}</p>}
          {canCancel ? (
            <button
              className="button button-danger"
              onClick={() => setShowConfirmation(true)}
              type="button"
            >
              Cancel booking
            </button>
          ) : booking.status === 'confirmed' ? (
            <p className="text-[0.86rem] leading-[1.55] text-muted">Cancellation is unavailable after the event starts.</p>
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
