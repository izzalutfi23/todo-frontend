import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import Button from '../../components/ui/Button'
import TextField from '../../components/ui/TextField'
import { authService } from '../../services/auth'
import { getApiError, getFieldErrors } from '../../utils/apiError'
import { isValidEmail, passwordMessage, requiredMessage } from '../../utils/validation'

interface FieldErrors {
  name?: string
  email?: string
  password?: string
  phone?: string
}

export default function RegisterPage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [error, setError] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [jobdesc, setJobdesc] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    document.title = 'NextTask | Daftar Akun'
  }, [])

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')

    const nextErrors: FieldErrors = {}
    if (!name.trim()) nextErrors.name = requiredMessage('Nama lengkap')
    if (!email.trim()) nextErrors.email = requiredMessage('Email')
    else if (!isValidEmail(email)) nextErrors.email = 'Format email belum benar.'
    const passwordError = passwordMessage(password)
    if (passwordError) nextErrors.password = passwordError

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setIsLoading(true)

    try {
      const response = await authService.register({
        name: name.trim(),
        email: email.trim(),
        password,
        jobdesc: jobdesc.trim() || undefined,
        phone: phone.trim() || undefined,
      })

      // Sengaja tidak menyimpan token di sini.
      // Sesi baru dibuat setelah pengguna login secara sah.
      navigate('/login', {
        state: {
          registered: true,
          email: email.trim(),
          message:
            response.message ||
            'Akun berhasil dibuat. Cek email kamu untuk verifikasi sebelum masuk.',
        },
      })
    } catch (err) {
      const apiFieldErrors = getFieldErrors(err)
      const mapped: FieldErrors = {}

      if (apiFieldErrors.name) mapped.name = apiFieldErrors.name
      if (apiFieldErrors.email) mapped.email = apiFieldErrors.email
      if (apiFieldErrors.password) mapped.password = apiFieldErrors.password
      if (apiFieldErrors.phone) mapped.phone = apiFieldErrors.phone

      if (Object.keys(mapped).length > 0) {
        setFieldErrors(mapped)
      } else {
        setError(getApiError(err, 'Pendaftaran gagal. Coba lagi.'))
      }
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
    <AuthLayout maxWidth={480}>
      <header className="nt-auth-header">
        <span className="nt-auth-eyebrow">
          <i className="bi bi-person-plus" aria-hidden="true" />
          Daftar
        </span>
        <h1 className="nt-auth-title">Buat akun baru</h1>
        <p className="nt-auth-subtitle">Mulai kelola target, tugas, dan catatan dalam satu tempat.</p>
      </header>

      {error ? (
        <div className="nt-alert nt-alert--error nt-auth-alert" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          <span>{error}</span>
        </div>
      ) : null}

      <form className="nt-auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label="Nama lengkap"
          placeholder="Nama kamu"
          autoComplete="name"
          icon="bi-person"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            if (fieldErrors.name) setFieldErrors((current) => ({ ...current, name: undefined }))
          }}
          error={fieldErrors.name}
        />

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

        <div className="nt-auth-row">
          <TextField
            label="Pekerjaan"
            placeholder="Contoh: Programmer"
            autoComplete="organization-title"
            icon="bi-briefcase"
            value={jobdesc}
            onChange={(event) => setJobdesc(event.target.value)}
          />

          <TextField
            label="No. HP"
            type="tel"
            placeholder="081234567890"
            autoComplete="tel"
            inputMode="tel"
            icon="bi-phone"
            value={phone}
            onChange={(event) => {
              setPhone(event.target.value)
              if (fieldErrors.phone) {
                setFieldErrors((current) => ({ ...current, phone: undefined }))
              }
            }}
            error={fieldErrors.phone}
            hint="Opsional."
          />
        </div>

        <TextField
          label="Password"
          type="password"
          placeholder="Buat password"
          autoComplete="new-password"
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
          hint="Minimal 8 karakter."
        />

        <Button type="submit" size="lg" fullWidth loading={isLoading} loadingText="Membuat akun…">
          Daftar akun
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
        Daftar dengan Google
      </Button>

      <p className="nt-auth-footer">
        Sudah punya akun? <Link to="/login">Masuk di sini</Link>
      </p>
    </AuthLayout>
  )
}
