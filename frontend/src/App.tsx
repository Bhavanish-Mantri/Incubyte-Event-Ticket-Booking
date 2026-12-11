import { BrowserRouter, Navigate, Outlet, Route, Routes, useParams } from 'react-router-dom'

import { AuthProvider } from './auth/AuthContext'
import { useAuth } from './auth/useAuth'
import { AppLayout } from './components/AppLayout'
import { LoadingState } from './components/Feedback'
import { AdminEventFormPage } from './pages/AdminEventFormPage'
import { AdminEventsPage } from './pages/AdminEventsPage'
import { BookingDetailPage } from './pages/BookingDetailPage'
import { EventDetailPage } from './pages/EventDetailPage'
import { EventsPage } from './pages/EventsPage'
import { LoginPage } from './pages/LoginPage'
import { MyBookingsPage } from './pages/MyBookingsPage'
import { RegisterPage } from './pages/RegisterPage'

function ProtectedRoute() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingState label="Restoring your session…" />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

function PublicRoute() {
  const { user, loading } = useAuth()

  if (loading) return <LoadingState label="Restoring your session…" />
  if (user) return <Navigate to="/events" replace />
  return <Outlet />
}

function AdminRoute() {
  const { user } = useAuth()
  if (user?.role !== 'admin') return <Navigate to="/events" replace />
  return <Outlet />
}

function EventDetailRoute() {
  const { eventId = '' } = useParams()
  return <EventDetailPage key={eventId} eventId={eventId} />
}

function BookingDetailRoute() {
  const { bookingId = '' } = useParams()
  return <BookingDetailPage key={bookingId} bookingId={bookingId} />
}

function AdminEventFormRoute() {
  const { eventId } = useParams()
  return <AdminEventFormPage key={eventId ?? 'new'} eventId={eventId} />
}

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route element={<PublicRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route index element={<Navigate to="/events" replace />} />
          <Route path="/events" element={<EventsPage />} />
          <Route path="/events/:eventId" element={<EventDetailRoute />} />
          <Route path="/bookings" element={<MyBookingsPage />} />
          <Route path="/bookings/:bookingId" element={<BookingDetailRoute />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/events" element={<AdminEventsPage />} />
            <Route path="/admin/events/new" element={<AdminEventFormRoute />} />
            <Route path="/admin/events/:eventId/edit" element={<AdminEventFormRoute />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
