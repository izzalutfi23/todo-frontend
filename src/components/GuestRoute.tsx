import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { ReactNode } from 'react'

interface GuestRouteProps {
  children: ReactNode
}

/**
 * Halaman auth hanya untuk pengguna yang belum masuk.
 * Pengguna dengan sesi aktif langsung diarahkan ke dashboard.
 */
export default function GuestRoute({ children }: GuestRouteProps) {
  const { isAuthenticated } = useAuth()

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return children
}
