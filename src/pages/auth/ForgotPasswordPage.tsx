import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import Button from '../../components/ui/Button'
import TextField from '../../components/ui/TextField'
import { authService } from '../../services/auth'
import { getApiError, getFieldErrors } from '../../utils/apiError'
import { isValidEmail, requiredMessage } from '../../utils/validation'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState('')
  const [successNote, setSuccessNote] = useState('')
  const [cooldown, setCooldown] = useState(0)

  useEffect(() => {
    document.title = 'NextTask | Lupa Password'
  }, [])

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setInterval(() => {
      setCooldown((current) => (current <= 1 ? 0 : current - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [cooldown])

  const sendRequest = async (isResend = false) => {
    setError('')
    setEmailError('')

    if (!email.trim()) {
      setEmailError(requiredMessage('Email'))
      return
    }
    if (!isValidEmail(email)) {
      setEmailError('Format email belum benar.')
      return
    }

    setIsLoading(true)
    try {
      await authService.forgotPassword({ email: email.trim() })
      setIsSuccess(true)
      setSuccessNote(isResend ? 'Tautan reset sudah dikirim ulang.' : '')
      setCooldown(60)
    } catch (err) {
      const fieldErrors = getFieldErrors(err)
      if (fieldErrors.email) {
        setEmailError(fieldErrors.email)
      } else {
        setError(getApiError(err, 'Gagal mengirim tautan reset. Coba lagi.'))
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void sendRequest(false)
  }

  return (
    <AuthLayout>
      <header className="nt-auth-header">
        <span className="nt-auth-eyebrow">
          <i className="bi bi-shield-lock" aria-hidden="true" />
          Pemulihan akun
        </span>
        <h1 className="nt-auth-title">Lupa password?</h1>
        <p className="nt-auth-subtitle">
          Masukkan email akun kamu. Kami akan mengirim tautan untuk membuat password baru.
        </p>
      </header>

      {error ? (
        <div className="nt-alert nt-alert--error nt-auth-alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      {isSuccess ? (
        <div className="nt-auth-success">
          <span className="nt-auth-success__icon" aria-hidden="true">
            <i className="bi bi-envelope-check" />
          </span>
          <h2 className="nt-auth-success__title">Periksa email kamu</h2>
          <p className="nt-auth-success__text">
            Tautan reset password dikirim ke <strong>{email}</strong>. Cek inbox atau folder spam.
            Tautan mungkin membutuhkan beberapa menit untuk tiba.
          </p>

          {successNote ? (
            <div className="nt-alert nt-alert--success nt-auth-alert" role="status">
              <i className="bi bi-check-circle" aria-hidden="true" />
              <span>{successNote}</span>
            </div>
          ) : null}

          <div className="d-grid gap-2">
            <Button
              type="button"
              variant="secondary"
              fullWidth
              onClick={() => void sendRequest(true)}
              loading={isLoading}
              loadingText="Mengirim ulang…"
              disabled={cooldown > 0}
            >
              {cooldown > 0 ? `Kirim ulang dalam ${cooldown} detik` : 'Kirim ulang tautan'}
            </Button>
            <Link to="/login" className="nt-btn nt-btn--primary nt-btn--lg nt-btn--full">
              Kembali ke halaman masuk
            </Link>
          </div>
        </div>
      ) : (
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
              if (emailError) setEmailError('')
            }}
            error={emailError}
          />

          <Button type="submit" size="lg" fullWidth loading={isLoading} loadingText="Mengirim…">
            Kirim tautan reset
          </Button>
        </form>
      )}

      <Link to="/login" className="nt-auth-back">
        <i className="bi bi-arrow-left" aria-hidden="true" />
        Kembali ke halaman masuk
      </Link>
    </AuthLayout>
  )
}
