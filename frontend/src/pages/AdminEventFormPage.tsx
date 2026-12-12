import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { EventForm } from '../components/EventForm'
import { ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import type { EventCreateMutation, EventMutation, EventSummary } from '../types/api'

export function AdminEventFormPage({ eventId }: { eventId?: string }) {
  const [event, setEvent] = useState<EventSummary | null>(null)
  const [loading, setLoading] = useState(Boolean(eventId))
  const [error, setError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!eventId) return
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
          requestError instanceof ApiError || requestError instanceof Error
            ? requestError.message
            : 'The event could not be loaded.',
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
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  async function saveEvent(payload: EventMutation | EventCreateMutation) {
    if (eventId) {
      const updatePayload: EventMutation = {
        event_code: payload.event_code,
        name: payload.name,
        venue: payload.venue,
        category: payload.category,
        date_time: payload.date_time,
        ticket_price: payload.ticket_price,
      }
      const updated = await api.updateEvent(Number(eventId), updatePayload)
      setEvent(updated)
    } else if ('seats_available' in payload) {
      setEvent(await api.createEvent(payload))
    } else {
      throw new Error('Available seats are required when creating an event.')
    }
  }

  return (
    <div className="page-wrap admin-form-page">
      <Link className="back-link" to="/admin/events">← Back to event management</Link>
      {loading && <LoadingState label="Loading event…" />}
      {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
      {!loading && (!eventId || event) && (
        <>
          <section className="page-intro">
            <div>
              <p className="eyebrow">Admin workspace</p>
              <h1>{eventId ? 'Edit event' : 'Create event'}</h1>
              <p className="intro-copy">
                {eventId
                  ? 'Update the event details shown to attendees.'
                  : 'Add a gathering for people to discover and book.'}
              </p>
            </div>
          </section>
          <div className="admin-form-card">
            <EventForm
              initialEvent={event ?? undefined}
              submitLabel={eventId ? 'Save event' : 'Create event'}
              successMessage={eventId ? 'Event updated successfully.' : 'Event created successfully.'}
              onSubmit={saveEvent}
            />
          </div>
        </>
      )}
    </div>
  )
}
