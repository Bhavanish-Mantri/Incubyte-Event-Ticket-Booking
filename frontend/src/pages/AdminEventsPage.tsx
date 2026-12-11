import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { FormEvent } from 'react'

import { ConfirmDialog } from '../components/ConfirmDialog'
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import { formatRupees } from '../services/currency'
import type { EventSummary } from '../types/api'

function AddSeatsForm({
  event,
  onUpdated,
}: {
  event: EventSummary
  onUpdated: (updated: EventSummary) => void
}) {
  const [seats, setSeats] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function addSeats(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const quantity = Number(seats)
    if (!Number.isSafeInteger(quantity) || quantity < 1) {
      setError('Enter a positive whole number of seats.')
      return
    }

    setLoading(true)
    setError('')
    try {
      onUpdated(await api.addEventSeats(event.id, quantity))
      setSeats('')
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Available seats could not be updated.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <form className="add-seats-form" onSubmit={addSeats}>
      <label className="field">
        <span>Seats to add for {event.name}</span>
        <input
          aria-label={`Seats to add for ${event.name}`}
          type="number"
          min="1"
          step="1"
          value={seats}
          onChange={(changeEvent) => setSeats(changeEvent.target.value)}
          required
        />
      </label>
      <button
        className="button button-secondary"
        disabled={loading || !Number.isSafeInteger(Number(seats)) || Number(seats) < 1}
        type="submit"
        aria-label={`Add seats for ${event.name}`}
      >
        {loading ? 'Adding…' : 'Add seats'}
      </button>
      {error && <p className="form-alert" role="alert">{error}</p>}
    </form>
  )
}

export function AdminEventsPage() {
  const [events, setEvents] = useState<EventSummary[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [eventToDelete, setEventToDelete] = useState<EventSummary | null>(null)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    let active = true
    api
      .getEvents({ page: 1, page_size: 100 })
      .then((result) => {
        if (active) {
          setEvents(result.items)
          setError('')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError || requestError instanceof Error
            ? requestError.message
            : 'Events could not be loaded.',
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

  function updateEvent(updated: EventSummary) {
    setEvents((current) => current?.map((event) => event.id === updated.id ? updated : event) ?? [])
    setSuccess('Available seats updated.')
    setError('')
  }

  async function deleteEvent() {
    if (!eventToDelete) return
    setDeleting(true)
    setError('')
    setSuccess('')
    try {
      await api.deleteEvent(eventToDelete.id)
      setEvents((current) => current?.filter((event) => event.id !== eventToDelete.id) ?? [])
      setSuccess('Event deleted successfully.')
      setEventToDelete(null)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The event could not be deleted.',
      )
      setEventToDelete(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="page-wrap admin-page">
      <section className="page-intro admin-page-intro">
        <div>
          <p className="eyebrow">Admin workspace</p>
          <h1>Manage events</h1>
          <p className="intro-copy">Keep event details and available inventory up to date.</p>
        </div>
        <Link className="button button-primary" to="/admin/events/new">Add event</Link>
      </section>
      {success && <p className="notice-banner" role="status">{success}</p>}
      {loading && <LoadingState label="Loading events…" />}
      {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
      {!loading && !error && events?.length === 0 && (
        <EmptyState
          title="No upcoming events to manage."
          message="Create an event to make it available for discovery and booking."
        />
      )}
      {!loading && !error && events && events.length > 0 && (
        <div className="admin-event-list">
          {events.map((event) => (
            <article className="admin-event-card" key={event.id}>
              <div className="admin-event-header">
                <div>
                  <p className="eyebrow">{event.event_code} · {event.category}</p>
                  <h2>{event.name}</h2>
                  <p className="booking-meta">
                    {event.venue} · {new Date(event.date_time).toLocaleString()}
                  </p>
                </div>
                <div className="admin-event-inventory">
                  <span>{event.seats_available} seats available</span>
                  <strong>{formatRupees(event.ticket_price)}</strong>
                </div>
              </div>
              <div className="admin-event-actions">
                <Link
                  className="button button-secondary"
                  to={`/admin/events/${event.id}/edit`}
                >
                  Edit event
                </Link>
                <AddSeatsForm event={event} onUpdated={updateEvent} />
                <button
                  className="button button-danger"
                  onClick={() => setEventToDelete(event)}
                  type="button"
                  aria-label={`Delete ${event.name}`}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      {eventToDelete && (
        <ConfirmDialog
          title={`Delete ${eventToDelete.name}?`}
          message="This cannot be undone. Events with booking history cannot be deleted."
          confirmLabel="Confirm delete"
          cancelLabel="Keep event"
          busy={deleting}
          onCancel={() => setEventToDelete(null)}
          onConfirm={deleteEvent}
        />
      )}
    </div>
  )
}
