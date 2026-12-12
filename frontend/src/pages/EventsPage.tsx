import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import { EventCard } from '../components/EventCard'
import { EmptyState, ErrorState, LoadingState } from '../components/Feedback'
import { ApiError, api } from '../services/api'
import type { EventFilters, EventPage } from '../types/api'

const pageSize = 12

function localDateToIso(value: string): string | undefined {
  return value ? new Date(value).toISOString() : undefined
}

export function EventsPage() {
  const [draft, setDraft] = useState({
    name: '',
    venue: '',
    category: '',
    fromDate: '',
    toDate: '',
    minPrice: '',
    maxPrice: '',
  })
  const [filters, setFilters] = useState<EventFilters>({})
  const [page, setPage] = useState(1)
  const [reloadKey, setReloadKey] = useState(0)
  const [results, setResults] = useState<EventPage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    api
      .getEvents({ ...filters, page, page_size: pageSize })
      .then((pageResult) => {
        if (active) {
          setResults(pageResult)
          setError('')
        }
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(
          requestError instanceof ApiError
            ? requestError.message
            : requestError instanceof Error
              ? requestError.message
              : 'Events could not be loaded. Please try again.',
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters, page, reloadKey])

  function applyFilters(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setPage(1)
    setFilters({
      name: draft.name.trim() || undefined,
      venue: draft.venue.trim() || undefined,
      category: draft.category || undefined,
      from_datetime: localDateToIso(draft.fromDate),
      to_datetime: localDateToIso(draft.toDate),
      min_price: draft.minPrice || undefined,
      max_price: draft.maxPrice || undefined,
    })
  }

  function clearFilters() {
    setLoading(true)
    setDraft({
      name: '',
      venue: '',
      category: '',
      fromDate: '',
      toDate: '',
      minPrice: '',
      maxPrice: '',
    })
    setFilters({})
    setPage(1)
  }

  function retryLoading() {
    setLoading(true)
    setReloadKey((key) => key + 1)
  }

  const totalPages = results ? Math.ceil(results.total / results.page_size) : 0

  return (
    <div className="mx-auto w-[calc(100%-48px)] max-w-[1180px] pt-14 max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:pt-8">
      <section className="relative flex min-h-[235px] items-center justify-between max-[680px]:min-h-0 max-[680px]:py-[23px] max-[680px]:pb-8">
        <div>
          <p className="eyebrow">Your next story starts here</p>
          <h1 className="m-0 max-w-[650px] font-serif text-[clamp(2.7rem,5vw,4.65rem)] font-normal leading-[0.99] tracking-[-0.06em] text-ink max-[680px]:text-5xl">
            Find your next moment.
          </h1>
          <p className="mt-[18px] max-w-[580px] text-base leading-[1.65] text-muted max-[680px]:max-w-[400px] max-[680px]:text-[0.93rem]">
            A handpicked window into the concerts, conversations, and gatherings ahead.
          </p>
        </div>
        <div className="intro-stamp" aria-hidden="true">
          <span>GO</span>
          <span>OUT</span>
          <span>MORE</span>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e8e9e3] bg-white p-6 shadow-[0_8px_26px_rgb(34_47_39_/_4%)] max-[680px]:p-4" aria-label="Search events">
        <form className="grid grid-cols-4 items-end gap-4 max-[900px]:grid-cols-2 max-[680px]:gap-3" onSubmit={applyFilters}>
          <label className="field max-[680px]:col-span-2">
            <span>Event name</span>
            <input
              type="search"
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="Try live music"
            />
          </label>
          <label className="field max-[680px]:col-span-2">
            <span>Venue</span>
            <input
              type="search"
              value={draft.venue}
              onChange={(event) => setDraft({ ...draft, venue: event.target.value })}
              placeholder="Where do you want to go?"
            />
          </label>
          <label className="field">
            <span>Category</span>
            <select
              value={draft.category}
              onChange={(event) => setDraft({ ...draft, category: event.target.value })}
            >
              <option value="">All categories</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </label>
          <label className="field">
            <span>From</span>
            <input
              type="datetime-local"
              value={draft.fromDate}
              onChange={(event) => setDraft({ ...draft, fromDate: event.target.value })}
            />
          </label>
          <label className="field">
            <span>To</span>
            <input
              type="datetime-local"
              value={draft.toDate}
              onChange={(event) => setDraft({ ...draft, toDate: event.target.value })}
            />
          </label>
          <label className="field">
            <span>Minimum price</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.minPrice}
              onChange={(event) => setDraft({ ...draft, minPrice: event.target.value })}
              placeholder="₹"
            />
          </label>
          <label className="field">
            <span>Maximum price</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={draft.maxPrice}
              onChange={(event) => setDraft({ ...draft, maxPrice: event.target.value })}
              placeholder="₹"
            />
          </label>
          <div className="flex items-center gap-2 max-[680px]:col-span-2 max-[680px]:grid max-[680px]:grid-cols-[1fr_auto]">
            <button className="button button-primary" type="submit">
              Apply filters
            </button>
            <button className="button button-quiet" onClick={clearFilters} type="button">
              Clear
            </button>
          </div>
        </form>
      </section>

      <section className="pt-[55px] max-[680px]:pt-[38px]" aria-labelledby="results-heading">
        <div className="mb-[22px] flex items-end justify-between">
          <div>
            <p className="eyebrow mb-[7px]">Explore what’s ahead</p>
            <h2 id="results-heading" className="m-0 font-serif text-[2rem] font-normal tracking-[-0.04em] text-ink">
              Upcoming events
            </h2>
          </div>
          {results && !loading && (
            <span className="pb-1 text-[0.85rem] text-muted">
              {results.total} {results.total === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        {loading && <LoadingState label="Loading events…" />}
        {!loading && error && (
          <ErrorState message={error} onRetry={retryLoading} />
        )}
        {!loading && !error && results?.items.length === 0 && (
          <EmptyState
            title="No events just yet."
            message={
              Object.values(filters).some(Boolean)
                ? 'No events match those filters.'
                : 'There are no upcoming events right now. Check back soon.'
            }
          />
        )}
        {!loading && !error && results && results.items.length > 0 && (
          <>
            <div className="grid grid-cols-3 gap-5 max-[900px]:grid-cols-2 max-[680px]:grid-cols-1">
              {results.items.map((event) => <EventCard event={event} key={event.id} />)}
            </div>
            {totalPages > 1 && (
              <nav className="mt-7 flex items-center justify-center gap-[18px] text-[0.85rem] text-muted max-[680px]:gap-2 max-[680px]:text-[0.76rem]" aria-label="Event pages">
                <button
                  className="button button-secondary max-[680px]:min-h-[38px] max-[680px]:px-[11px]"
                  disabled={page <= 1}
                  onClick={() => {
                    setLoading(true)
                    setPage((current) => current - 1)
                  }}
                  type="button"
                >
                  Previous
                </button>
                <span>Page {page} of {totalPages}</span>
                <button
                  className="button button-secondary max-[680px]:min-h-[38px] max-[680px]:px-[11px]"
                  disabled={page >= totalPages}
                  onClick={() => {
                    setLoading(true)
                    setPage((current) => current + 1)
                  }}
                  type="button"
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}
      </section>
    </div>
  )
}
