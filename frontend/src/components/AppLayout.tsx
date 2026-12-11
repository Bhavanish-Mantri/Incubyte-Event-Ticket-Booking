import { Link, Outlet } from 'react-router-dom'

import { useAuth } from '../auth/useAuth'

export function AppLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to={user ? '/events' : '/login'} aria-label="Gather home">
            <span className="brand-mark" aria-hidden="true">
              G
            </span>
            <span>gather</span>
          </Link>
          <nav className="main-nav" aria-label="Main navigation">
            {user ? (
              <>
                <Link className="nav-link" to="/events">
                  Discover
                </Link>
                <Link className="nav-link" to="/bookings">
                  My bookings
                </Link>
                <span className="nav-user">{user.name}</span>
                {user.role === 'admin' && (
                  <>
                    <Link className="nav-link" to="/admin/events">
                      Manage events
                    </Link>
                    <Link className="button button-small" to="/admin/events/new">
                      Add event
                    </Link>
                    <span className="role-pill">Administrator</span>
                  </>
                )}
                <button className="button button-quiet" onClick={logout} type="button">
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="nav-link" to="/login">
                  Sign in
                </Link>
                <Link className="button button-small" to="/register">
                  Create account
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="main-content">
        <Outlet />
      </main>
      <footer className="site-footer">
        <p>Make room for a good story.</p>
        <span>Gather · Event discovery</span>
      </footer>
    </div>
  )
}
