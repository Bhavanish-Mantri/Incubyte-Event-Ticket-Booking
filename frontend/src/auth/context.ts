import { createContext } from 'react'

import type { LoginRequest, RegistrationRequest, UserProfile } from '../types/api'

export interface AuthContextValue {
  user: UserProfile | null
  loading: boolean
  sessionError: string | null
  login: (credentials: LoginRequest) => Promise<void>
  register: (details: RegistrationRequest) => Promise<void>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)
