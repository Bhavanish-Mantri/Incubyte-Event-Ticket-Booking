export type UserRole = 'user' | 'admin'

export interface UserProfile {
  id: number
  name: string
  email: string
  role: UserRole
  created_at: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface RegistrationRequest {
  name: string
  email: string
  password: string
}

export interface TokenResponse {
  access_token: string
  token_type: 'bearer'
  expires_in: number
  user: UserProfile
}

export interface EventSummary {
  id: number
  event_code: string
  name: string
  venue: string
  category: string
  date_time: string
  ticket_price: string
  seats_available: number
  description?: string
}

export interface EventPage {
  items: EventSummary[]
  page: number
  page_size: number
  total: number
}

export interface EventFilters {
  name?: string
  venue?: string
  category?: string
  from_datetime?: string
  to_datetime?: string
  min_price?: string
  max_price?: string
  page?: number
  page_size?: number
}

export interface ApiErrorPayload {
  detail: string
  code?: string
}
