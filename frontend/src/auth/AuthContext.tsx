import { useCallback, useEffect, useMemo, useState } from 'react'

import { ApiError, api } from '../services/api'
import { AuthContext } from './context'
import type { LoginRequest, RegistrationRequest, UserProfile } from '../types/api'
const tokenKey = 'access_token'

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem(tokenKey)))
  const [sessionError, setSessionError] = useState<string | null>(null)

  const logout = useCallback(() => {
    sessionStorage.removeItem(tokenKey)
    setUser(null)
    setSessionError(null)
  }, [])

  useEffect(() => {
    let active = true
    const handleExpiredSession = () => {
      sessionStorage.removeItem(tokenKey)
      setUser(null)
      setLoading(false)
      setSessionError('Your session has expired. Please sign in again.')
    }

    window.addEventListener('auth:expired', handleExpiredSession)
    if (sessionStorage.getItem(tokenKey)) {
      api
        .getCurrentUser()
        .then((profile) => {
          if (active) setUser(profile)
        })
        .catch((requestError: unknown) => {
          if (!active || (requestError instanceof ApiError && requestError.status === 401)) return
          setSessionError(
            requestError instanceof Error
              ? requestError.message
              : 'Your session could not be restored. Please try again.',
          )
        })
        .finally(() => {
          if (active) setLoading(false)
        })
    }

    return () => {
      active = false
      window.removeEventListener('auth:expired', handleExpiredSession)
    }
  }, [logout])

  const login = useCallback(async (credentials: LoginRequest) => {
    const result = await api.login(credentials)
    sessionStorage.setItem(tokenKey, result.access_token)
    setSessionError(null)
    setUser(result.user)
  }, [])

  const register = useCallback(async (details: RegistrationRequest) => {
    await api.register(details)
  }, [])

  const value = useMemo(
    () => ({ user, loading, sessionError, login, register, logout }),
    [user, loading, sessionError, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
