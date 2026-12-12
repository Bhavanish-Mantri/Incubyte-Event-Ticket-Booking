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
    <section className="mx-auto mt-[54px] grid min-h-[650px] w-[min(1080px,calc(100%-48px))] grid-cols-[1.05fr_0.95fr] items-center gap-[70px] max-[900px]:grid-cols-[0.9fr_1.1fr] max-[900px]:gap-[35px] max-[680px]:my-7 max-[680px]:w-[calc(100%-32px)] max-[680px]:grid-cols-1 max-[680px]:gap-7">
      <div className="auth-aside">
        <p className="eyebrow">A little more life, together</p>
        <h1>Find your next moment.</h1>
        <p>Discover gatherings worth looking forward to, from live music to new ideas.</p>
        <div className="mt-[55px] flex items-center gap-2.5 text-[0.82rem] font-semibold text-[#405949]">
          <span className="text-[1.3rem] text-[#b46b4f]">✳</span>
          <span>Good plans start here.</span>
        </div>
      </div>
      <div className="w-full max-w-[420px] justify-self-center">
        <p className="eyebrow">Welcome back</p>
        <h2 className="m-0 font-serif text-[2rem] font-normal tracking-[-0.045em] text-ink">
          Sign in to Gather
        </h2>
        <p className="my-[9px] mb-6 text-[0.86rem] leading-[1.55] text-muted">
          Pick up where your next great experience begins.
        </p>
        {notice && <p className="mb-4 rounded-[9px] border border-[#cfe0d1] bg-[#edf6ee] px-[13px] py-[11px] text-[0.82rem] text-[#315d3b]">{notice}</p>}
        {sessionError && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{sessionError}</p>}
        {error && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{error}</p>}
        <form className="flex flex-col gap-[15px]" onSubmit={handleSubmit}>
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
        <p className="mt-[23px] text-center text-[0.82rem] text-muted">
          New to Gather? <Link to="/register">Create an account</Link>
        </p>
      </div>
    </section>
  )
}
