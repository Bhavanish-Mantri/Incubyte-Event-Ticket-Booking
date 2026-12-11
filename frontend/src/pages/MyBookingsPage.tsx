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
    <div className="page-wrap bookings-page">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Your plans, all in one place</p>
          <h1>My bookings</h1>
          <p className="intro-copy">Keep track of the events you’re looking forward to.</p>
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
          <div className="booking-grid">
            {bookings.map((booking) => <BookingCard booking={booking} key={booking.id} />)}
          </div>
        )}
      </section>
    </div>
  )
}
