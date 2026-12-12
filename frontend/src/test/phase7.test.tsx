import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import { AuthProvider } from '../auth/AuthContext'
import { AppRoutes } from '../App'

const userProfile = {
  id: 8,
  name: 'Asha Rao',
  email: 'asha@example.com',
  role: 'user' as const,
  created_at: '2026-12-01T10:00:00Z',
}
const adminProfile = { ...userProfile, role: 'admin' as const }

const eventFixture = {
  id: 21,
  event_code: 'JAZZ-021',
  name: 'Evening Jazz',
  venue: 'Riverside Hall',
  category: 'concert',
  date_time: '2027-03-20T13:00:00Z',
  ticket_price: '125.50',
  seats_available: 5,
}

const bookingFixture = {
  id: 101,
  event_id: eventFixture.id,
  event_name: eventFixture.name,
  event_venue: eventFixture.venue,
  event_date_time: eventFixture.date_time,
  tickets: 2,
  unit_price: '125.50',
  total_price: '251.00',
  booked_at: '2026-12-11T10:30:00Z',
  status: 'confirmed' as const,
}
const cancelledBookingFixture = {
  ...bookingFixture,
  id: 102,
  event_name: 'Previous Showcase',
  status: 'cancelled' as const,
}

const fetchMock = vi.fn<typeof fetch>()

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function renderApp(path: string) {
  sessionStorage.setItem('access_token', 'phase7-test-token')
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function installApi(
  profile: typeof userProfile | typeof adminProfile,
  handler: typeof fetch,
) {
  fetchMock.mockImplementation(async (input, init) => {
    const url = String(input)
    if (url.endsWith('/auth/me')) return jsonResponse(profile)
    return handler(input, init)
  })
}

function eventList(events = [eventFixture]) {
  return { items: events, page: 1, page_size: 12, total: events.length }
}

beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('ticket booking', () => {
  it('validates ticket quantity and calculates totals in paise', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async () => jsonResponse(eventFixture))
    renderApp(`/events/${eventFixture.id}`)

    await user.click(await screen.findByRole('button', { name: 'Book tickets' }))
    const quantity = screen.getByLabelText('Number of tickets')
    expect(screen.getByText('₹125.50')).toBeInTheDocument()
    expect(screen.getByText('Total: ₹125.50')).toBeInTheDocument()

    await user.clear(quantity)
    await user.type(quantity, '0')
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
    await user.clear(quantity)
    await user.type(quantity, '3')
    expect(screen.getByText('Total: ₹376.50')).toBeInTheDocument()
    await user.clear(quantity)
    await user.type(quantity, '6')
    expect(screen.getByRole('button', { name: 'Confirm booking' })).toBeDisabled()
  })

  it('submits a booking, shows the server confirmation, and refreshes inventory', async () => {
    const user = userEvent.setup()
    let eventReads = 0
    installApi(userProfile, async (input, init) => {
      const url = String(input)
      if (url.endsWith(`/events/${eventFixture.id}`)) {
        eventReads += 1
        return jsonResponse({ ...eventFixture, seats_available: eventReads > 1 ? 3 : 5 })
      }
      if (url.endsWith(`/events/${eventFixture.id}/book`) && init?.method === 'POST') {
        return jsonResponse(bookingFixture, 201)
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp(`/events/${eventFixture.id}`)

    await user.click(await screen.findByRole('button', { name: 'Book tickets' }))
    await user.clear(screen.getByLabelText('Number of tickets'))
    await user.type(screen.getByLabelText('Number of tickets'), '2')
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('heading', { name: 'Booking confirmed' })).toBeInTheDocument()
    expect(screen.getByText(/Booking #101/)).toBeInTheDocument()
    expect(screen.getByText('₹251.00')).toBeInTheDocument()
    expect(await screen.findByText('3 seats available')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Book tickets' })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`/events/${eventFixture.id}/book$`)),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      }),
    )
  })

  it('shows insufficient-inventory errors from the booking API', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input) => {
      if (String(input).endsWith(`/events/${eventFixture.id}`)) return jsonResponse(eventFixture)
      return jsonResponse(
        { detail: 'There are not enough seats available.', code: 'INSUFFICIENT_SEATS' },
        409,
      )
    })
    renderApp(`/events/${eventFixture.id}`)

    await user.click(await screen.findByRole('button', { name: 'Book tickets' }))
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('There are not enough seats available.')
    expect(screen.queryByRole('heading', { name: 'Booking confirmed' })).not.toBeInTheDocument()
  })

  it('reports general booking API failures without showing a false confirmation', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input) => {
      if (String(input).endsWith(`/events/${eventFixture.id}`)) return jsonResponse(eventFixture)
      return jsonResponse({ detail: 'Booking service is unavailable.', code: 'INTERNAL_SERVER_ERROR' }, 500)
    })
    renderApp(`/events/${eventFixture.id}`)

    await user.click(await screen.findByRole('button', { name: 'Book tickets' }))
    await user.click(screen.getByRole('button', { name: 'Confirm booking' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Booking service is unavailable.')
    expect(screen.queryByRole('heading', { name: 'Booking confirmed' })).not.toBeInTheDocument()
  })

  it('disables booking for sold-out and already-started events', async () => {
    installApi(userProfile, async (input) => {
      const url = String(input)
      if (url.endsWith(`/events/${eventFixture.id}`)) {
        return jsonResponse({ ...eventFixture, date_time: '2026-01-01T10:00:00Z' })
      }
      if (url.endsWith('/events/22')) {
        return jsonResponse({ ...eventFixture, id: 22, seats_available: 0 })
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })

    const view = renderApp(`/events/${eventFixture.id}`)
    expect(await screen.findByRole('button', { name: 'Event has started' })).toBeDisabled()
    view.unmount()

    renderApp('/events/22')
    expect(await screen.findByRole('button', { name: 'Sold out' })).toBeDisabled()
  })
})

describe('my bookings and cancellation', () => {
  it('lists the authenticated user’s bookings and links to booking details', async () => {
    installApi(userProfile, async (input) => {
      if (String(input).endsWith('/bookings/me')) {
        return jsonResponse([bookingFixture, cancelledBookingFixture])
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/bookings')

    const booking = await screen.findByRole('article', { name: /Evening Jazz/i })
    expect(within(booking).getByText('2 tickets')).toBeInTheDocument()
    expect(within(booking).getByText('₹251.00')).toBeInTheDocument()
    expect(within(booking).getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
    expect(within(booking).getByRole('link', { name: 'View booking' })).toHaveAttribute(
      'href',
      '/bookings/101',
    )
  })

  it('shows an empty state and API errors for booking history', async () => {
    installApi(userProfile, async () => jsonResponse([]))
    const view = renderApp('/bookings')
    expect(await screen.findByText('No bookings yet.')).toBeInTheDocument()
    view.unmount()

    installApi(userProfile, async () =>
      jsonResponse({ detail: 'Bookings could not be loaded.', code: 'INTERNAL_SERVER_ERROR' }, 500),
    )
    renderApp('/bookings')
    expect(await screen.findByRole('alert')).toHaveTextContent('Bookings could not be loaded.')
  })

  it('surfaces booking detail API errors', async () => {
    installApi(userProfile, async () =>
      jsonResponse({ detail: 'Booking not found.', code: 'BOOKING_NOT_FOUND' }, 404),
    )
    renderApp('/bookings/999')

    expect(await screen.findByRole('alert')).toHaveTextContent('Booking not found.')
  })

  it('shows booking details and asks for confirmation before cancellation', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input) => {
      if (String(input).endsWith('/bookings/101')) return jsonResponse(bookingFixture)
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/bookings/101')

    expect(await screen.findByRole('heading', { name: 'Booking #101' })).toBeInTheDocument()
    expect(screen.getByText('Riverside Hall')).toBeInTheDocument()
    expect(screen.getByText('2', { selector: 'dd' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel booking' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Cancel this booking?')
    expect(fetchMock).not.toHaveBeenCalledWith(
      expect.stringMatching(/\/bookings\/101\/cancel$/),
      expect.anything(),
    )
  })

  it('cancels a booking after confirmation and reflects the returned status', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input, init) => {
      const url = String(input)
      if (url.endsWith('/bookings/101')) return jsonResponse(bookingFixture)
      if (url.endsWith('/bookings/101/cancel') && init?.method === 'POST') {
        return jsonResponse({ ...bookingFixture, status: 'cancelled' })
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/bookings/101')

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))

    expect(await screen.findByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cancel booking' })).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/bookings\/101\/cancel$/),
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('shows cancellation failures without changing booking status', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input) => {
      const url = String(input)
      if (url.endsWith('/bookings/101')) return jsonResponse(bookingFixture)
      if (url.endsWith('/bookings/101/cancel')) {
        return jsonResponse({ detail: 'The event has already started.', code: 'EVENT_ALREADY_STARTED' }, 409)
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/bookings/101')

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('The event has already started.')
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })

  it('surfaces an already-cancelled response without changing the displayed status', async () => {
    const user = userEvent.setup()
    installApi(userProfile, async (input) => {
      const url = String(input)
      if (url.endsWith('/bookings/101')) return jsonResponse(bookingFixture)
      if (url.endsWith('/bookings/101/cancel')) {
        return jsonResponse(
          { detail: 'This booking has already been cancelled.', code: 'BOOKING_ALREADY_CANCELLED' },
          409,
        )
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/bookings/101')

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }))
    await user.click(screen.getByRole('button', { name: 'Confirm cancellation' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('This booking has already been cancelled.')
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
  })
})

describe('admin event management', () => {
  it('allows admins to access the management screen and denies normal users', async () => {
    installApi(adminProfile, async (input) => {
      if (String(input).includes('/events?') || String(input).endsWith('/events')) {
        return jsonResponse(eventList())
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    const view = renderApp('/admin/events')
    expect(await screen.findByRole('heading', { name: 'Manage events' })).toBeInTheDocument()
    expect(
      screen.getAllByRole('link', { name: 'Add event' }).some(
        (link) => link.getAttribute('href') === '/admin/events/new',
      ),
    ).toBe(true)
    view.unmount()

    installApi(userProfile, async (input) => {
      if (String(input).includes('/events?') || String(input).endsWith('/events')) {
        return jsonResponse(eventList())
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/admin/events')
    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Manage events' })).not.toBeInTheDocument()
  })

  it('creates an event with the documented fields', async () => {
    const user = userEvent.setup()
    installApi(adminProfile, async (input, init) => {
      if (String(input).endsWith('/events') && init?.method === 'POST') {
        return jsonResponse(eventFixture, 201)
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/admin/events/new')

    await user.type(await screen.findByLabelText('Event code'), 'JAZZ-021')
    await user.type(screen.getByLabelText('Event name'), 'Evening Jazz')
    await user.type(screen.getByLabelText('Venue'), 'Riverside Hall')
    await user.type(screen.getByLabelText('Category'), 'concert')
    await user.type(screen.getByLabelText('Date and time'), '2027-03-20T18:30')
    await user.type(screen.getByLabelText('Ticket price'), '125.50')
    await user.type(screen.getByLabelText('Available seats'), '5')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByText('Event created successfully.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/events$/),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"event_code":"JAZZ-021"'),
      }),
    )
  })

  it('displays API authorization failures in event forms', async () => {
    const user = userEvent.setup()
    installApi(adminProfile, async (input, init) => {
      if (String(input).endsWith('/events') && init?.method === 'POST') {
        return jsonResponse({ detail: 'Administrator access is required.', code: 'PERMISSION_DENIED' }, 403)
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/admin/events/new')

    await user.type(await screen.findByLabelText('Event code'), 'JAZZ-021')
    await user.type(screen.getByLabelText('Event name'), 'Evening Jazz')
    await user.type(screen.getByLabelText('Venue'), 'Riverside Hall')
    await user.type(screen.getByLabelText('Category'), 'concert')
    await user.type(screen.getByLabelText('Date and time'), '2027-03-20T18:30')
    await user.type(screen.getByLabelText('Ticket price'), '125.50')
    await user.type(screen.getByLabelText('Available seats'), '5')
    await user.click(screen.getByRole('button', { name: 'Create event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Administrator access is required.')
    expect(screen.queryByText('Event created successfully.')).not.toBeInTheDocument()
  })

  it('edits an event using the documented full-update endpoint', async () => {
    const user = userEvent.setup()
    installApi(adminProfile, async (input, init) => {
      const url = String(input)
      if (url.endsWith('/events/21') && !init?.method) return jsonResponse(eventFixture)
      if (url.endsWith('/events/21') && init?.method === 'PUT') {
        return jsonResponse({ ...eventFixture, name: 'Evening Jazz Updated' })
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/admin/events/21/edit')

    expect(screen.queryByLabelText('Available seats')).not.toBeInTheDocument()
    const name = await screen.findByLabelText('Event name')
    await user.clear(name)
    await user.type(name, 'Evening Jazz Updated')
    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(await screen.findByText('Event updated successfully.')).toBeInTheDocument()
    const updateCall = fetchMock.mock.calls.find(
      ([input, init]) => String(input).endsWith('/events/21') && init?.method === 'PUT',
    )
    expect(updateCall).toBeDefined()
    expect(JSON.parse(String(updateCall?.[1]?.body))).not.toHaveProperty('seats_available')
  })

  it('confirms event deletion and adds available seats through the API', async () => {
    const user = userEvent.setup()
    installApi(adminProfile, async (input, init) => {
      const url = String(input)
      if (url.includes('/events?') && !init?.method) return jsonResponse(eventList())
      if (url.endsWith('/events/21/add-seats') && init?.method === 'POST') {
        return jsonResponse({ ...eventFixture, seats_available: 10 })
      }
      if (url.endsWith('/events/21') && init?.method === 'DELETE') {
        return new Response(null, { status: 204 })
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/admin/events')

    await user.type(
      await screen.findByLabelText('Seats to add for Evening Jazz'),
      '5',
    )
    await user.click(screen.getByRole('button', { name: 'Add seats for Evening Jazz' }))
    expect(await screen.findByText('10 seats available')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Delete Evening Jazz' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent('Delete Evening Jazz?')
    await user.click(screen.getByRole('button', { name: 'Confirm delete' }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringMatching(/\/events\/21$/),
        expect.objectContaining({ method: 'DELETE' }),
      )
    })
    expect(await screen.findByText('Event deleted successfully.')).toBeInTheDocument()
  })
})
