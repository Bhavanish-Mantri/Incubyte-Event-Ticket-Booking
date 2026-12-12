import { Link, Outlet } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-[5] border-b border-ink/10 bg-paper/95 backdrop-blur-[14px]">
        <div className="mx-auto flex h-[76px] w-[calc(100%-48px)] max-w-[1180px] items-center justify-between max-[680px]:h-auto max-[680px]:min-h-[66px] max-[680px]:gap-2 max-[680px]:py-2">
          <Link className="inline-flex items-center gap-2.5 text-[1.35rem] font-extrabold tracking-[-0.07em] text-ink no-underline" to={user ? '/events' : '/login'} aria-label="Gather home">
            <span className="grid size-[34px] place-items-center rounded-[12px_12px_12px_4px] bg-gather text-base tracking-[-0.04em] text-white" aria-hidden="true">
              G
            </span>
            <span>gather</span>
          </Link>
          <nav className="flex items-center gap-5 max-[680px]:max-w-[78%] max-[680px]:flex-wrap max-[680px]:justify-end max-[680px]:gap-x-2.5 max-[680px]:gap-y-[7px]" aria-label="Main navigation">
            {user ? (
              <>
                <Link className="text-[0.9rem] text-[#505a52] no-underline hover:text-gather max-[680px]:text-xs" to="/events">
                  Discover
                </Link>
                <Link className="text-[0.9rem] text-[#505a52] no-underline hover:text-gather max-[680px]:text-xs" to="/bookings">
                  My bookings
                </Link>
                <span className="text-[0.9rem] text-[#505a52] max-[680px]:hidden">{user.name}</span>
                {user.role === 'admin' && (
                  <>
                    <Link className="text-[0.9rem] text-[#505a52] no-underline hover:text-gather max-[680px]:text-xs" to="/admin/events">
                      Manage events
                    </Link>
                    <Link className="button button-small max-[680px]:min-h-[34px] max-[680px]:px-2.5 max-[680px]:text-xs" to="/admin/events/new">
                      Add event
                    </Link>
                    <span className="rounded-full bg-mint px-2.5 py-[5px] text-xs font-bold text-gather-dark">Administrator</span>
                  </>
                )}
                <button className="button button-quiet max-[680px]:min-h-[34px] max-[680px]:px-2.5 max-[680px]:text-xs" onClick={logout} type="button">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="text-[0.9rem] text-[#505a52] no-underline hover:text-gather max-[680px]:text-xs" to="/login">
                  Sign in
                </Link>
                <Link className="button button-small max-[680px]:min-h-[34px] max-[680px]:px-2.5 max-[680px]:text-xs" to="/register">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="mx-auto mt-[68px] flex w-[calc(100%-48px)] max-w-[1180px] justify-between border-t border-line py-[22px] pb-7 text-[0.8rem] text-muted max-[680px]:mt-[46px] max-[680px]:w-[calc(100%-32px)] max-[680px]:max-w-[560px] max-[680px]:gap-3 max-[680px]:text-[0.72rem]">
        <p className="font-semibold text-ink">Make room for a good story.</p>
        <span>Gather · Event discovery</span>
      </footer>
    </div>
  )
}
