import { useState, useEffect } from 'react'
import { Link, useNavigate, useLocation, type Location } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/auth'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  // Handle state from register page
  useEffect(() => {
    const state = location.state as Location['state'] & { registered?: boolean; email?: string }

    if (state?.registered && state?.email) {
      setSuccessMsg(`Akun ${state.email} berhasil dibuat. Silakan masuk.`)
      // Clear the state so it doesn't show again on refresh
      navigate(location.pathname, { replace: true })
    }
  }, [location, navigate])

  useEffect(() => {
    document.title = 'NextTask | Masuk'
  }, [])

  // Clear success message after 5 seconds
  useEffect(() => {
    if (successMsg) {
      const timer = setTimeout(() => setSuccessMsg(''), 5000)
      return () => clearTimeout(timer)
    }
  }, [successMsg])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      await login(email, password)
      navigate('/dashboard')
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string } } }
      const message = axiosError.response?.data?.message || 'Login gagal. Silakan coba lagi.'
      setError(message)
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      const response = await authService.googleRedirect()
      window.location.href = response.data.redirect_url
    } catch {
      setError('Gagal redirect ke Google. Silakan coba lagi.')
    }
  }

  return (
    <AuthLayout>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Selamat Datang Kembali!</h5>
        <p className="text-muted small mb-0">Silakan masuk ke akun Anda.</p>
      </div>

      {successMsg && (
        <div className="alert alert-success py-2 px-3 mb-3" role="alert">
          <i className="bi bi-check-circle me-2"></i>
          {successMsg}
        </div>
      )}

      {error && (
        <div className="alert alert-danger py-2 px-3 mb-3" role="alert">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="email" className="form-label fw-medium small">
            Alamat Email
          </label>
          <input
            type="email"
            className="form-control form-control-lg fs-6"
            id="email"
            placeholder="contoh@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label fw-medium small mb-0">
            Password
          </label>
          <input
            type="password"
            className="form-control form-control-lg fs-6 mt-1"
            id="password"
            placeholder="Masukkan password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="text-end mb-3">
          <Link to="/forgot-password" className="text-decoration-none small text-primary">
            Lupa Password?
          </Link>
        </div>

        <div className="d-grid gap-2 mt-4">
          <button
            type="submit"
            className="btn btn-primary btn-lg fs-6 fw-medium"
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                Memuat...
              </>
            ) : (
              'Masuk'
            )}
          </button>
        </div>
      </form>

      <div className="divider text-muted small fw-medium">ATAU</div>

      <div className="d-grid gap-2">
        <button
          type="button"
          className="btn btn-outline-dark btn-lg fs-6 d-flex align-items-center justify-content-center gap-2"
          onClick={handleGoogleLogin}
        >
          <i className="bi bi-google text-danger"></i>
          Masuk dengan Google
        </button>
      </div>

      <div className="text-center mt-4 pt-2">
        <p className="text-muted small mb-0">
          Belum punya akun?{' '}
          <Link to="/register" className="text-primary fw-medium text-decoration-none">
            Daftar sekarang
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
