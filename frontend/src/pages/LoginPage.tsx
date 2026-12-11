import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'

export function LoginPage() {
  const { login, sessionError } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const notice = (location.state as { notice?: string } | null)?.notice
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await login({ email, password })
      const destination = (location.state as { from?: { pathname?: string } } | null)?.from
        ?.pathname
      navigate(destination || '/events', { replace: true })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not sign you in. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-aside">
        <p className="eyebrow">A little more life, together</p>
        <h1>Find your next moment.</h1>
        <p>Discover gatherings worth looking forward to, from live music to new ideas.</p>
        <div className="aside-note">
          <span className="note-mark">✳</span>
          <span>Good plans start here.</span>
        </div>
      </div>
      <div className="auth-card">
        <p className="eyebrow">Welcome back</p>
        <h2>Sign in to Gather</h2>
        <p className="muted-copy">Pick up where your next great experience begins.</p>
        {notice && <p className="notice-banner">{notice}</p>}
        {sessionError && <p className="form-alert" role="alert">{sessionError}</p>}
        {error && <p className="form-alert" role="alert">{error}</p>}
        <form className="form-stack" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email address</span>
            <input
              autoComplete="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label className="field">
            <span>Password</span>
            <input
              autoComplete="current-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </label>
          <button className="button button-primary button-wide" disabled={submitting} type="submit">
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          New to Gather? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </section>
  )
}
