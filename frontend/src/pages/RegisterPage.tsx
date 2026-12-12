import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (password !== confirmation) {
      setError("Passwords don't match. Please check and try again.")
      return
    }

    setSubmitting(true)
    try {
      await register({ name, email, password })
      navigate('/login', {
        replace: true,
        state: { notice: 'Your account is ready. Sign in to continue.' },
      })
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'We could not create your account. Please try again.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="mx-auto mt-[54px] grid min-h-[650px] w-[min(1080px,calc(100%-48px))] grid-cols-[1.05fr_0.95fr] items-center gap-[70px] max-[900px]:grid-cols-[0.9fr_1.1fr] max-[900px]:gap-[35px] max-[680px]:my-7 max-[680px]:w-[calc(100%-32px)] max-[680px]:grid-cols-1 max-[680px]:gap-7">
      <div className="auth-aside">
        <p className="eyebrow">Your calendar, with more possibility</p>
        <h1>Make a date with something new.</h1>
        <p>Join Gather to find upcoming events and keep the good plans close.</p>
        <div className="mt-[55px] flex items-center gap-2.5 text-[0.82rem] font-semibold text-[#405949]">
          <span className="text-[1.3rem] text-[#b46b4f]">✳</span>
          <span>Curiosity looks good on you.</span>
        </div>
      </div>
      <div className="w-full max-w-[420px] justify-self-center">
        <p className="eyebrow">Get started</p>
        <h2 className="m-0 font-serif text-[2rem] font-normal tracking-[-0.045em] text-ink">
          Create your account
        </h2>
        <p className="my-[9px] mb-6 text-[0.86rem] leading-[1.55] text-muted">
          A few details, then you’re on your way.
        </p>
        {error && <p className="mb-4 rounded-[9px] border border-[#f0cfc4] bg-[#fff5f1] px-[13px] py-[11px] text-[0.82rem] text-[#984b37]" role="alert">{error}</p>}
        <form className="flex flex-col gap-[15px]" onSubmit={handleSubmit}>
          <label className="field">
            <span>Full name</span>
            <input
              autoComplete="name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={100}
            />
          </label>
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
              autoComplete="new-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={8}
            />
          </label>
          <small className="-mt-2.5 text-[0.73rem] text-muted">Use at least 8 characters.</small>
          <label className="field">
            <span>Confirm password</span>
            <input
              autoComplete="new-password"
              type="password"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              required
              minLength={8}
            />
          </label>
          <button className="button button-primary button-wide" disabled={submitting} type="submit">
            {submitting ? 'Creating account…' : 'Create account'}
          </button>
        </form>
        <p className="mt-[23px] text-center text-[0.82rem] text-muted">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </section>
  )
}
