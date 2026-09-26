import { ReactNode } from 'react'
import '../../assets/css/auth.css'

interface AuthLayoutProps {
  children: ReactNode
  maxWidth?: number
}

export default function AuthLayout({ children, maxWidth = 420 }: AuthLayoutProps) {
  return (
    <div className="auth-wrapper">
      <div
        className="card auth-card shadow-sm"
        style={{ maxWidth: `${maxWidth}px` }}
      >
        <div className="card-body p-4 p-sm-5">
          {/* Logo */}
          <div className="text-center mb-4">
            <img
              src="/img/todo-full.png"
              alt="NextTask Logo"
              className="img-fluid"
              style={{ maxHeight: '85px' }}
            />
          </div>

          {/* Content */}
          {children}
        </div>
      </div>
    </div>
  )
}
