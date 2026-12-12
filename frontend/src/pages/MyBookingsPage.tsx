import { useEffect, useState } from 'react'

import { BookingCard } from '../components/BookingCard'
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import type { BookingSummary } from '../types/api'

export function MyBookingsPage() {
  const [bookings, setBookings] = useState<BookingSummary[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    api
      .getMyBookings()
      .then((result) => {
        if (active) {
          setBookings(result)
          setError('')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError || requestError instanceof Error
            ? requestError.message
            : 'Your bookings could not be loaded.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  function retryLoading() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  return (
    <div className="mx-auto w-[calc(100%-48px)] max-w-[1040px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <section className="flex min-h-[235px] items-center justify-between max-[680px]:min-h-0 max-[680px]:py-[23px] max-[680px]:pb-8">
        <div>
          <p className="eyebrow">Your plans, all in one place</p>
          <h1 className="m-0 max-w-[650px] font-serif text-[clamp(2.7rem,5vw,4.65rem)] font-normal leading-[0.99] tracking-[-0.06em] text-ink max-[680px]:text-5xl">
            My bookings
          </h1>
          <p className="mt-[18px] max-w-[580px] text-base leading-[1.65] text-muted max-[680px]:max-w-[400px] max-[680px]:text-[0.93rem]">
            Keep track of the events you’re looking forward to.
          </p>
        </div>
      </section>
      <section className="booking-list" aria-label="Your bookings">
        {loading && <LoadingState label="Loading your bookings…" />}
        {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
        {!loading && !error && bookings?.length === 0 && (
          <EmptyState
            title="No bookings yet."
            message="When you book an event, its details and status will appear here."
          />
        )}
        {!loading && !error && bookings && bookings.length > 0 && (
          <div className="grid gap-4">
            {bookings.map((booking) => <BookingCard booking={booking} key={booking.id} />)}
          </div>
        )}
      </section>
    </div>
  )
}
