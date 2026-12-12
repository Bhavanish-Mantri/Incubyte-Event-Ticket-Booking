import { useState } from 'react'
import type { FormEvent } from 'react'

import { formatPaise, rupeesToPaise } from '../services/currency'
import type { EventCreateMutation, EventMutation, EventSummary } from '../types/api'

interface EventFormValues {
  event_code: string
  name: string
  venue: string
  category: string
  date_time: string
  ticket_price: string
  seats_available: string
}

function toLocalDateTime(value: string): string {
  const date = new Date(value)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16)
}

function formValues(event?: EventSummary): EventFormValues {
  return {
    event_code: event?.event_code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    date_time: event ? toLocalDateTime(event.date_time) : '',
    ticket_price: event?.ticket_price ?? '',
    seats_available: event ? String(event.seats_available) : '0',
  }
}

export function EventForm({
  initialEvent,
  submitLabel,
  successMessage,
  onSubmit,
}: {
  initialEvent?: EventSummary
  submitLabel: string
  successMessage: string
  onSubmit: (event: EventMutation | EventCreateMutation) => Promise<void>
}) {
  const [values, setValues] = useState(() => formValues(initialEvent))
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const priceInPaise = rupeesToPaise(values.ticket_price)

  function update<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }))
  }

  async function submit(formEvent: FormEvent<HTMLFormElement>) {
    formEvent.preventDefault()
    const ticketPricePaise = rupeesToPaise(values.ticket_price)
    if (ticketPricePaise === null) {
      setError('Enter a ticket price with no more than two decimal places.')
      return
    }
    const seats = Number(values.seats_available)
    if (!initialEvent && (!Number.isSafeInteger(seats) || seats < 0)) {
      setError('Available seats must be a non-negative whole number.')
      return
    }

    setSubmitting(true)
    setError('')
    setSuccess('')
    try {
      const eventDetails: EventMutation = {
        event_code: values.event_code.trim(),
        name: values.name.trim(),
        venue: values.venue.trim(),
        category: values.category.trim(),
        date_time: new Date(values.date_time).toISOString(),
        ticket_price: `${ticketPricePaise / 100n}.${String(ticketPricePaise % 100n).padStart(2, '0')}`,
      }
      await onSubmit(
        initialEvent ? eventDetails : { ...eventDetails, seats_available: seats },
      )
      setSuccess(successMessage)
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'The event could not be saved. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form
      className="grid grid-cols-2 gap-[18px] max-[680px]:grid-cols-1 [&>.button]:col-span-full [&>.button]:justify-self-start"
      onSubmit={submit}
    >
      {error && <p className="col-span-full mb-0 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{error}</p>}
      {success && <p className="col-span-full mb-0 rounded-[9px] border border-[#cfe0d1] bg-[#edf6ee] px-[13px] py-[11px] text-[0.82rem] text-[#315d3b]" role="status">{success}</p>}
      <label className="field">
        <span>Event code</span>
        <input
          value={values.event_code}
          onChange={(event) => update('event_code', event.target.value)}
          required
          maxLength={50}
        />
      </label>
      <label className="field">
        <span>Event name</span>
        <input
          value={values.name}
          onChange={(event) => update('name', event.target.value)}
          required
          maxLength={200}
        />
      </label>
      <label className="field">
        <span>Venue</span>
        <input
          value={values.venue}
          onChange={(event) => update('venue', event.target.value)}
          required
          maxLength={200}
        />
      </label>
      <label className="field">
        <span>Category</span>
        <input
          value={values.category}
          onChange={(event) => update('category', event.target.value)}
          required
          maxLength={50}
          placeholder="concert"
        />
      </label>
      <label className="field">
        <span>Date and time</span>
        <input
          type="datetime-local"
          value={values.date_time}
          onChange={(event) => update('date_time', event.target.value)}
          required
        />
      </label>
      <label className="field">
        <span>Ticket price</span>
        <input
          type="number"
          min="0"
          step="0.01"
          value={values.ticket_price}
          onChange={(event) => update('ticket_price', event.target.value)}
          required
        />
      </label>
      {priceInPaise !== null && (
        <p className="-mt-2.5 col-span-full text-xs text-muted">
          Ticket price: {formatPaise(priceInPaise)}
        </p>
      )}
      {!initialEvent && (
        <label className="field">
          <span>Available seats</span>
          <input
            type="number"
            min="0"
            step="1"
            value={values.seats_available}
            onChange={(event) => update('seats_available', event.target.value)}
            required
          />
        </label>
      )}
      <button className="button button-primary" disabled={submitting} type="submit">
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  )
}
