import { createContext, useCallback, useContext, useState, useEffect, type ReactNode } from 'react'
import type { User } from '../types/auth'
import { authService } from '../services/auth'

interface AuthContextType {
  user: User | null
  setUser: (newUser: User) => void
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

function readStoredUser(): User | null {
  const storedUser = localStorage.getItem('user')
  if (!storedUser || storedUser === 'undefined' || storedUser === 'null') {
    return null
  }

  try {
    return JSON.parse(storedUser) as User
  } catch {
    localStorage.removeItem('user')
    localStorage.removeItem('token')
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  // Sesi dibaca sinkron saat pertama render supaya tidak ada flash halaman login.
  const [user, setUser] = useState<User | null>(readStoredUser)
  const isLoading = false

  // Listen for custom auth change event (for Google OAuth callback)
  useEffect(() => {
    const handleAuthChange = () => {
      const storedUser = localStorage.getItem('user')
      if (storedUser && storedUser !== 'undefined' && storedUser !== 'null') {
        try {
          setUser(JSON.parse(storedUser))
        } catch {
          setUser(null)
        }
      } else {
        setUser(null)
      }
    }

    window.addEventListener('auth-change', handleAuthChange)
    return () => window.removeEventListener('auth-change', handleAuthChange)
  }, [])

  const login = async (email: string, password: string) => {
    const response = await authService.login({ email, password })

    // Save to localStorage
    localStorage.setItem('token', response.data.access_token)
    localStorage.setItem('user', JSON.stringify(response.data.user))

    // Update state
    setUser(response.data.user)
  }

  const logout = async () => {
    try {
      await authService.logout()
    } catch {
      // Continue logout even if API fails
    }

    // Clear localStorage
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    // Update state
    setUser(null)
  }

  // Update user (pakai di ProfilePage untuk update photo)
  const updateUser = useCallback((newUser: User) => {
    setUser(newUser)
    localStorage.setItem('user', JSON.stringify(newUser))
  }, [])

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser: updateUser,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
