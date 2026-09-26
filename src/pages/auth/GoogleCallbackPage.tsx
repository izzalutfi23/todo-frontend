import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { authService } from '../../services/auth'

export default function GoogleCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [error, setError] = useState('')

  useEffect(() => {
    const token = searchParams.get('token')

    if (!token) {
      setError('Token tidak ditemukan')
      setTimeout(() => navigate('/login'), 2000)
      return
    }

    // Save token first
    localStorage.setItem('token', token)

    // Fetch user profile
    authService.getProfile()
      .then((response) => {
        // Save user to localStorage
        localStorage.setItem('user', JSON.stringify(response.data))
        // Dispatch custom event to update AuthContext
        window.dispatchEvent(new Event('auth-change'))
        // Redirect to dashboard
        navigate('/dashboard')
      })
      .catch(() => {
        // Clear token if fetch fails
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        // Dispatch custom event to update AuthContext
        window.dispatchEvent(new Event('auth-change'))
        setError('Gagal mengambil data pengguna. Silakan coba lagi.')
        setTimeout(() => navigate('/login'), 2000)
      })
  }, [searchParams, navigate])

  return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '100vh' }}>
      <div className="text-center">
        {error ? (
          <>
            <div className="text-danger mb-3">
              <i className="bi bi-exclamation-circle" style={{ fontSize: '3rem' }}></i>
            </div>
            <h5 className="fw-bold">Terjadi Kesalahan</h5>
            <p className="text-muted">{error}</p>
            <p className="text-muted small">Mengalihkan ke halaman login...</p>
          </>
        ) : (
          <>
            <div className="spinner-border text-primary mb-3" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
            <h5 className="fw-bold">Memproses Login...</h5>
            <p className="text-muted">Mohon tunggu sebentar</p>
          </>
        )}
      </div>
    </div>
  )
}
