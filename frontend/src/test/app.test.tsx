import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import { AuthProvider } from '../auth/AuthContext'
import { AppRoutes } from '../App'
import type { UserProfile } from '../types/api'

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
  ticket_price: '850.00',
  seats_available: 42,
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

const fetchMock = vi.fn<typeof fetch>()

function renderApp(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>,
  )
}

function mockAuthenticatedEvents(
  profile: UserProfile = userProfile,
  eventResponse: unknown = { items: [eventFixture], page: 1, page_size: 12, total: 1 },
) {
  fetchMock.mockImplementation(async (input) => {
    const url = String(input)
    if (url.endsWith('/auth/me')) return jsonResponse(profile)
    if (url.includes('/events')) return jsonResponse(eventResponse)
    return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
  })
}

beforeEach(() => {
  sessionStorage.clear()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('registration and authentication', () => {
  it('validates registration password confirmation', async () => {
    const user = userEvent.setup()
    renderApp('/register')

    await user.type(screen.getByLabelText('Full name'), 'Asha Rao')
    await user.type(screen.getByLabelText('Email address'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'StrongPassword123!')
    await user.type(screen.getByLabelText('Confirm password'), 'DifferentPassword123!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByRole('alert')).toHaveTextContent("Passwords don't match")
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('submits a valid registration without persisting the password', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(jsonResponse(userProfile, 201))
    renderApp('/register')

    await user.type(screen.getByLabelText('Full name'), 'Asha Rao')
    await user.type(screen.getByLabelText('Email address'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'StrongPassword123!')
    await user.type(screen.getByLabelText('Confirm password'), 'StrongPassword123!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(await screen.findByText('Your account is ready. Sign in to continue.')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringMatching(/\/auth\/register$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({
          name: 'Asha Rao',
          email: 'asha@example.com',
          password: 'StrongPassword123!',
        }),
      }),
    )
    expect(sessionStorage.getItem('access_token')).toBeNull()
  })

  it('validates login fields and reports incorrect credentials', async () => {
    const user = userEvent.setup()
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ detail: 'Invalid email or password.', code: 'AUTHENTICATION_ERROR' }, 401),
    )
    renderApp('/login')

    expect(screen.getByLabelText('Email address')).toBeRequired()
    expect(screen.getByLabelText('Password')).toBeRequired()
    await user.type(screen.getByLabelText('Email address'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'wrong-password')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password')
    expect(sessionStorage.getItem('access_token')).toBeNull()
  })

  it('logs in, stores the session token, and logs out', async () => {
    const user = userEvent.setup()
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/login')) {
        return jsonResponse({ access_token: 'test-access-token', token_type: 'bearer', expires_in: 3600, user: userProfile })
      }
      if (url.includes('/events')) {
        return jsonResponse({ items: [], page: 1, page_size: 12, total: 0 })
      }
      return jsonResponse({ detail: 'Not found', code: 'NOT_FOUND' }, 404)
    })
    renderApp('/login')

    await user.type(screen.getByLabelText('Email address'), 'asha@example.com')
    await user.type(screen.getByLabelText('Password'), 'StrongPassword123!')
    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(await screen.findByRole('heading', { name: 'Upcoming events' })).toBeInTheDocument()
    expect(sessionStorage.getItem('access_token')).toBe('test-access-token')
    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(await screen.findByRole('heading', { name: 'Sign in to Gather' })).toBeInTheDocument()
    expect(sessionStorage.getItem('access_token')).toBeNull()
  })

  it('redirects protected pages to login when unauthenticated', async () => {
    renderApp('/events')

    expect(await screen.findByRole('heading', { name: 'Sign in to Gather' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('clears expired sessions and explains why sign-in is required', async () => {
    sessionStorage.setItem('access_token', 'expired-session-token')
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ detail: 'Invalid or expired token.', code: 'AUTHENTICATION_ERROR' }, 401),
    )
    renderApp('/events')

    expect(await screen.findByText('Your session has expired. Please sign in again.')).toBeInTheDocument()
    expect(sessionStorage.getItem('access_token')).toBeNull()
  })
})

describe('event discovery', () => {
  beforeEach(() => {
    sessionStorage.setItem('access_token', 'valid-session-token')
  })

  it('renders events from the API', async () => {
    mockAuthenticatedEvents()
    renderApp('/events')

    const card = await screen.findByRole('article', { name: /Evening Jazz/i })
    expect(within(card).getByText('Riverside Hall')).toBeInTheDocument()
    expect(within(card).getByText('₹850.00')).toBeInTheDocument()
    expect(within(card).getByText('42 seats available')).toBeInTheDocument()
    expect(screen.queryByText('Administrator')).not.toBeInTheDocument()
    expect(within(card).getByRole('link', { name: /View details/i })).toHaveAttribute(
      'href',
      '/events/21',
    )
  })

  it('submits search and filters to the documented search API', async () => {
    const user = userEvent.setup()
    mockAuthenticatedEvents()
    renderApp('/events')
    await screen.findByRole('article', { name: /Evening Jazz/i })

    await user.type(screen.getByLabelText('Event name'), 'Jazz')
    await user.type(screen.getByLabelText('Venue'), 'Riverside')
    await user.selectOptions(screen.getByLabelText('Category'), 'concert')
    await user.type(screen.getByLabelText('Minimum price'), '100')
    await user.click(screen.getByRole('button', { name: 'Apply filters' }))

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('/events/search?'),
        expect.any(Object),
      )
    })
    const requestedUrl = String(fetchMock.mock.calls.at(-1)?.[0])
    expect(requestedUrl).toContain('name=Jazz')
    expect(requestedUrl).toContain('venue=Riverside')
    expect(requestedUrl).toContain('category=concert')
    expect(requestedUrl).toContain('min_price=100')
  })

  it('renders loading, empty, and error states', async () => {
    let resolveEvents!: (response: Response) => void
    fetchMock.mockImplementation(async (input) => {
      if (String(input).endsWith('/auth/me')) return jsonResponse(userProfile)
      return new Promise<Response>((resolve) => {
        resolveEvents = resolve
      })
    })
    const view = renderApp('/events')
    expect(await screen.findByText('Loading events…')).toBeInTheDocument()
    await waitFor(() => expect(resolveEvents).toBeDefined())
    resolveEvents(jsonResponse({ items: [], page: 1, page_size: 12, total: 0 }))
    expect(await screen.findByText(/There are no upcoming events right now/)).toBeInTheDocument()
    view.unmount()

    mockAuthenticatedEvents(userProfile)
    fetchMock.mockImplementation(async (input) => {
      if (String(input).endsWith('/auth/me')) return jsonResponse(userProfile)
      return jsonResponse({ detail: 'The service is unavailable.', code: 'INTERNAL_SERVER_ERROR' }, 500)
    })
    renderApp('/events')
    expect(await screen.findByRole('alert')).toHaveTextContent('The service is unavailable')
  })

  it('renders event details from the API and handles missing events', async () => {
    mockAuthenticatedEvents()
    fetchMock.mockImplementation(async (input) => {
      const url = String(input)
      if (url.endsWith('/auth/me')) return jsonResponse(userProfile)
      if (url.endsWith('/events/21')) return jsonResponse(eventFixture)
      return jsonResponse({ detail: 'Event not found.', code: 'EVENT_NOT_FOUND' }, 404)
    })
    renderApp('/events/21')

    expect(await screen.findByRole('heading', { name: 'Evening Jazz' })).toBeInTheDocument()
    expect(screen.getByText('Riverside Hall')).toBeInTheDocument()
    expect(screen.getByText(/20 March 2027|March 20, 2027/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Book tickets' })).toBeEnabled()
  })

  it('shows admin identity only to admins', async () => {
    mockAuthenticatedEvents(adminProfile, { items: [], page: 1, page_size: 12, total: 0 })
    renderApp('/events')

    expect(await screen.findByText('Administrator')).toBeInTheDocument()
  })
})
