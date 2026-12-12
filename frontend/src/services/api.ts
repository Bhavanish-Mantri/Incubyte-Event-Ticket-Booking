import type {
  ApiErrorPayload,
  BookingSummary,
  EventCreateMutation,
  EventFilters,
  EventMutation,
  EventPage,
  EventSummary,
  LoginRequest,
  RegistrationRequest,
  TokenResponse,
  UserProfile,
} from '../types/api'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(
  /\/+$/,
  '',
)

export class ApiError extends Error {
  readonly status: number
  readonly code?: string

  constructor(status: number, payload: ApiErrorPayload) {
    super(payload.detail || 'The request could not be completed.')
    this.name = 'ApiError'
    this.status = status
    this.code = payload.code
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body) headers.set('Content-Type', 'application/json')

  const token = sessionStorage.getItem('access_token')
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(`${apiBaseUrl}${path}`, { ...init, headers })
  const payload = (response.status === 204 ? undefined : await response.json()) as
    | T
    | ApiErrorPayload
    | undefined

  if (response.status === 401 && token) {
    sessionStorage.removeItem('access_token')
    window.dispatchEvent(new Event('auth:expired'))
  }

  if (!response.ok) {
    const errorPayload =
      payload && typeof payload === 'object' && 'detail' in payload
        ? (payload as ApiErrorPayload)
        : { detail: 'The request could not be completed.' }
    throw new ApiError(response.status, errorPayload)
  }
  return payload as T
}

function jsonBody(value: unknown): string {
  return JSON.stringify(value)
}

function eventQuery(filters: EventFilters): { path: string; query: string } {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }

  const activeFilters = Object.entries(filters).some(
    ([key, value]) => key !== 'page' && key !== 'page_size' && value !== undefined && value !== '',
  )
  return {
    path: activeFilters ? '/events/search' : '/events',
    query: search.toString(),
  }
}

export const api = {
  login(credentials: LoginRequest): Promise<TokenResponse> {
    return request('/auth/login', { method: 'POST', body: jsonBody(credentials) })
  },

  register(details: RegistrationRequest): Promise<UserProfile> {
    return request('/auth/register', { method: 'POST', body: jsonBody(details) })
  },

  getCurrentUser(): Promise<UserProfile> {
    return request('/auth/me')
  },

  getEvents(filters: EventFilters = {}): Promise<EventPage> {
    const { path, query } = eventQuery({ page: 1, page_size: 12, ...filters })
    return request(`${path}${query ? `?${query}` : ''}`)
  },

  getEvent(eventId: string): Promise<EventSummary> {
    return request(`/events/${encodeURIComponent(eventId)}`)
  },

  bookEvent(eventId: number, tickets: number): Promise<BookingSummary> {
    return request(`/events/${eventId}/book`, {
      method: 'POST',
      body: jsonBody({ tickets }),
    })
  },

  getMyBookings(): Promise<BookingSummary[]> {
    return request('/bookings/me')
  },

  getBooking(bookingId: string): Promise<BookingSummary> {
    return request(`/bookings/${encodeURIComponent(bookingId)}`)
  },

  cancelBooking(bookingId: number): Promise<BookingSummary> {
    return request(`/bookings/${bookingId}/cancel`, { method: 'POST' })
  },

  createEvent(event: EventCreateMutation): Promise<EventSummary> {
    return request('/events', { method: 'POST', body: jsonBody(event) })
  },

  updateEvent(eventId: number, event: EventMutation): Promise<EventSummary> {
    return request(`/events/${eventId}`, { method: 'PUT', body: jsonBody(event) })
  },

  deleteEvent(eventId: number): Promise<void> {
    return request(`/events/${eventId}`, { method: 'DELETE' })
  },

  addEventSeats(eventId: number, seats: number): Promise<EventSummary> {
    return request(`/events/${eventId}/add-seats`, {
      method: 'POST',
      body: jsonBody({ seats }),
    })
  },
}
