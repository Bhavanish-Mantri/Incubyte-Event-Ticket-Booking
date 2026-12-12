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
    <form
      className="flex flex-wrap items-end gap-2 max-[680px]:grid max-[680px]:grid-cols-2 max-[680px]:items-end [&>.button]:min-h-[43px] [&>.button]:px-[13px] [&>.button]:text-[0.78rem] [&>.field]:w-[150px] max-[680px]:[&>.field]:col-span-full max-[680px]:[&>.field]:w-full [&>.field>span]:text-[0.72rem] [&>p]:m-0 [&>p]:max-w-[220px] [&>p]:basis-full max-[680px]:[&>p]:col-span-full"
      onSubmit={addSeats}
    >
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
      {error && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{error}</p>}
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
    <div className="mx-auto w-[calc(100%-48px)] max-w-[1040px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <section className="flex min-h-[235px] items-center justify-between gap-6 max-[680px]:min-h-0 max-[680px]:flex-col max-[680px]:items-start max-[680px]:py-[23px] max-[680px]:pb-8">
        <div>
          <p className="eyebrow">Admin workspace</p>
          <h1 className="m-0 max-w-[650px] font-serif text-[clamp(2.7rem,5vw,4.65rem)] font-normal leading-[0.99] tracking-[-0.06em] text-ink max-[680px]:text-5xl">
            Manage events
          </h1>
          <p className="mt-[18px] max-w-[580px] text-base leading-[1.65] text-muted max-[680px]:max-w-[400px] max-[680px]:text-[0.93rem]">
            Keep event details and available inventory up to date.
          </p>
        </div>
        <Link className="button button-primary" to="/admin/events/new">Add event</Link>
      </section>
      {success && <p className="mb-4 rounded-[9px] border border-[#cfe0d1] bg-[#edf6ee] px-[13px] py-[11px] text-[0.82rem] text-[#315d3b]" role="status">{success}</p>}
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
            <article className="grid gap-[18px] rounded-[15px] border border-line bg-white p-6 shadow-[0_12px_32px_rgb(34_47_39_/_5%)] max-[680px]:p-[18px]" key={event.id}>
              <div className="flex items-start justify-between gap-4 max-[680px]:flex-col">
                <div>
                  <p className="eyebrow mb-2">{event.event_code} · {event.category}</p>
                  <h2 className="m-0 font-serif text-[1.55rem] font-normal text-ink">{event.name}</h2>
                  <p className="text-[0.84rem] text-muted">
                    {event.venue} · {new Date(event.date_time).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-[7px] whitespace-nowrap text-[0.78rem] text-muted max-[680px]:items-start">
                  <span>{event.seats_available} seats available</span>
                  <strong className="text-base text-gather-dark">{formatRupees(event.ticket_price)}</strong>
                </div>
              </div>
              <div className="flex flex-wrap items-start gap-3 border-t border-line pt-4 max-[680px]:grid max-[680px]:grid-cols-2 max-[680px]:[&>form]:col-span-full">
                <Link
                  className="button button-secondary"
                  to={`/admin/events/${event.id}/edit`}
                >
                  Edit event
                </Link>
                <AddSeatsForm event={event} onUpdated={updateEvent} />
                <button
                  className="button button-danger max-[680px]:col-span-1 max-[680px]:w-full"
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
