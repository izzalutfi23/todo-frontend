import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import type { ReactNode } from 'react'

interface ProtectedRouteProps {
  children: ReactNode
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="nt-splash" role="status" aria-live="polite">
        <img className="nt-splash__mark" src="/img/todo-mark.png" alt="" width={52} height={52} />
        <span className="nt-splash__brand">NextTask</span>
        <span className="nt-splash__text">Menyiapkan ruang kerja kamu…</span>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  return children
}
