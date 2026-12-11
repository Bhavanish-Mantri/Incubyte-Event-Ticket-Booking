import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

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
    <div className="page-wrap">
      <section className="page-intro">
        <div>
          <p className="eyebrow">Your next story starts here</p>
          <h1>Find your next moment.</h1>
          <p className="intro-copy">
            A handpicked window into the concerts, conversations, and gatherings ahead.
          </p>
        </div>
        <div className="intro-stamp" aria-hidden="true">
          <span>GO</span>
          <span>OUT</span>
          <span>MORE</span>
        </div>
      </section>

      <section className="filter-panel" aria-label="Search events">
        <form className="filter-form" onSubmit={applyFilters}>
          <label className="field">
            <span>Event name</span>
            <input
              type="search"
              value={draft.name}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              placeholder="Try live music"
            />
          </label>
          <label className="field">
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
          <div className="filter-actions">
            <button className="button button-primary" type="submit">
              Apply filters
            </button>
            <button className="button button-quiet" onClick={clearFilters} type="button">
              Clear
            </button>
          </div>
        </form>
      </section>

      <section className="results-section" aria-labelledby="results-heading">
        <div className="section-heading">
          <div>
            <p className="eyebrow">Explore what’s ahead</p>
            <h2 id="results-heading">Upcoming events</h2>
          </div>
          {results && !loading && (
            <span className="result-count">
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
            <div className="event-grid">
              {results.items.map((event) => <EventCard event={event} key={event.id} />)}
            </div>
            {totalPages > 1 && (
              <nav className="pagination" aria-label="Event pages">
                <button
                  className="button button-secondary"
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
                  className="button button-secondary"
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
      <p className="phase-note">
        Ticket booking will be available soon. <Link to="/events">Keep exploring.</Link>
      </p>
    </div>
  )
}
