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
    <div className="mx-auto w-[calc(100%-48px)] max-w-[1040px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <Link className="mb-5 inline-block text-[0.79rem] font-bold text-gather no-underline hover:text-gather-dark" to="/admin/events">
        ← Back to event management
      </Link>
      {loading && <LoadingState label="Loading event…" />}
      {!loading && error && <ErrorState message={error} onRetry={retryLoading} />}
      {!loading && (!eventId || event) && (
        <>
          <section className="flex min-h-[235px] items-center justify-between max-[680px]:min-h-0 max-[680px]:py-[23px] max-[680px]:pb-8">
            <div>
              <p className="eyebrow">Admin workspace</p>
              <h1 className="m-0 max-w-[650px] font-serif text-[clamp(2.7rem,5vw,4.65rem)] font-normal leading-[0.99] tracking-[-0.06em] text-ink max-[680px]:text-5xl">
                {eventId ? 'Edit event' : 'Create event'}
              </h1>
              <p className="mt-[18px] max-w-[580px] text-base leading-[1.65] text-muted max-[680px]:max-w-[400px] max-[680px]:text-[0.93rem]">
                {eventId
                  ? 'Update the event details shown to attendees.'
                  : 'Add a gathering for people to discover and book.'}
              </p>
            </div>
          </section>
          <div className="max-w-[680px] rounded-[15px] border border-line bg-white p-6 shadow-[0_12px_32px_rgb(34_47_39_/_5%)] max-[680px]:p-[18px]">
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
