import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import Button from '../../components/ui/Button'
import TextField from '../../components/ui/TextField'
import { useAuth } from '../../context/AuthContext'
import { authService } from '../../services/auth'
import { getApiError } from '../../utils/apiError'
import { isValidEmail, requiredMessage } from '../../utils/validation'

interface FieldErrors {
  email?: string
  password?: string
}

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [error, setError] = useState('')
  const [successMsg, setSuccessMsg] = useState(() => {
    const state = location.state as { registered?: boolean; email?: string; message?: string } | null
    if (!state?.registered) return ''
    return (
      state.message ||
      (state.email
        ? `Akun ${state.email} berhasil dibuat. Cek email untuk verifikasi sebelum masuk.`
        : 'Akun berhasil dibuat. Cek email untuk verifikasi sebelum masuk.')
    )
  })
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)

  useEffect(() => {
    document.title = 'NextTask | Masuk'
  }, [])

  useEffect(() => {
    const state = location.state as { registered?: boolean } | null
    if (state?.registered) {
      navigate(location.pathname, { replace: true, state: null })
    }
  }, [location, navigate])

  useEffect(() => {
    if (!successMsg) return
    const timer = window.setTimeout(() => setSuccessMsg(''), 6000)
    return () => window.clearTimeout(timer)
  }, [successMsg])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const nextErrors: FieldErrors = {}
    if (!email.trim()) nextErrors.email = requiredMessage('Email')
    else if (!isValidEmail(email)) nextErrors.email = 'Format email belum benar.'
    if (!password) nextErrors.password = requiredMessage('Password')

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setIsLoading(true)

    try {
      await login(email.trim(), password)
      navigate('/dashboard')
    } catch (err) {
      setError(getApiError(err, 'Login gagal. Periksa email dan password kamu.'))
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    setError('')
    setIsGoogleLoading(true)
    try {
      const response = await authService.googleRedirect()
      window.location.href = response.data.redirect_url
    } catch (err) {
      setError(getApiError(err, 'Gagal membuka Google. Coba lagi.'))
      setIsGoogleLoading(false)
    }
  }

  return (
    <AuthLayout>
      <header className="nt-auth-header">
        <span className="nt-auth-eyebrow">
          <i className="bi bi-stars" aria-hidden="true" />
          Masuk
        </span>
        <h1 className="nt-auth-title">Selamat datang kembali</h1>
        <p className="nt-auth-subtitle">Masuk untuk melanjutkan ke ruang kerja kamu.</p>
      </header>

      {successMsg ? (
        <div className="nt-alert nt-alert--success nt-auth-alert" role="status">
          <i className="bi bi-check-circle" aria-hidden="true" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {error ? (
        <div className="nt-alert nt-alert--error nt-auth-alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form className="nt-auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Alamat email"
          type="email"
          placeholder="contoh@email.com"
          autoComplete="email"
          inputMode="email"
          icon="bi-envelope"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value)
            if (fieldErrors.email) setFieldErrors((current) => ({ ...current, email: undefined }))
          }}
          error={fieldErrors.email}
        />

        <TextField
          label="Password"
          type="password"
          placeholder="Masukkan password"
          autoComplete="current-password"
          icon="bi-lock"
          passwordToggle
          value={password}
          onChange={(event) => {
            setPassword(event.target.value)
            if (fieldErrors.password) {
              setFieldErrors((current) => ({ ...current, password: undefined }))
            }
          }}
          error={fieldErrors.password}
        />

        <div className="nt-auth-meta">
          <Link to="/forgot-password" className="nt-auth-link">
            Lupa password?
          </Link>
        </div>

        <Button type="submit" size="lg" fullWidth loading={isLoading} loadingText="Memeriksa…">
          Masuk
        </Button>
      </form>

      <div className="nt-auth-divider">atau</div>

      <Button
        type="button"
        variant="google"
        size="lg"
        fullWidth
        loading={isGoogleLoading}
        loadingText="Membuka Google…"
        onClick={handleGoogleLogin}
      >
        <i className="bi bi-google" aria-hidden="true" />
        Masuk dengan Google
      </Button>

      <p className="nt-auth-footer">
        Belum punya akun? <Link to="/register">Daftar sekarang</Link>
      </p>
    </AuthLayout>
  )
}
