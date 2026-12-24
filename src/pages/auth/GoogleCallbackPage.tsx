import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import Button from '../../components/ui/Button'
import { authService } from '../../services/auth'
import { getApiError } from '../../utils/apiError'

export default function GoogleCallbackPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    document.title = 'NextTask | Menyelesaikan Masuk'
  }, [])

  useEffect(() => {
    let cancelled = false

    const completeSignIn = async () => {
      setIsLoading(true)
      setError('')

      if (!token) {
        setError('Token masuk tidak ditemukan. Silakan ulangi proses masuk dengan Google.')
        setIsLoading(false)
        return
      }

      localStorage.setItem('token', token)

      try {
        const response = await authService.getProfile()
        if (cancelled) return

        localStorage.setItem('user', JSON.stringify(response.data))
        window.dispatchEvent(new Event('auth-change'))
        navigate('/dashboard', { replace: true })
      } catch (err) {
        if (cancelled) return

        localStorage.removeItem('token')
        localStorage.removeItem('user')
        window.dispatchEvent(new Event('auth-change'))
        setError(getApiError(err, 'Gagal mengambil data pengguna. Silakan coba lagi.'))
        setIsLoading(false)
      }
    }

    void completeSignIn()

    return () => {
      cancelled = true
    }
  }, [token, attempt, navigate])

  return (
    <AuthLayout maxWidth={430}>
      <div className="nt-auth-status">
        {isLoading ? (
          <>
            <span className="nt-auth-status__icon nt-auth-status__icon--loading" aria-hidden="true">
              <span className="nt-auth-spinner" />
            </span>
            <h1 className="nt-auth-status__title">Menyelesaikan masuk</h1>
            <p className="nt-auth-status__text">
              Kami sedang menghubungkan akun Google kamu dengan NextTask. Mohon tunggu sebentar.
            </p>
          </>
        ) : (
          <>
            <span className="nt-auth-status__icon nt-auth-status__icon--error" aria-hidden="true">
              <i className="bi bi-exclamation-circle" />
            </span>
            <h1 className="nt-auth-status__title">Masuk belum berhasil</h1>
            <p className="nt-auth-status__text">{error}</p>
            <div className="nt-auth-status__actions">
              {token ? (
                <Button
                  type="button"
                  size="lg"
                  fullWidth
                  onClick={() => setAttempt((current) => current + 1)}
                >
                  Coba lagi
                </Button>
              ) : null}
              <Link to="/login" className="nt-btn nt-btn--secondary nt-btn--lg nt-btn--full">
                Kembali ke halaman masuk
              </Link>
            </div>
          </>
        )}
      </div>
    </AuthLayout>
  )
}
