import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { authService } from '../../services/auth'

export default function RegisterPage() {
  const navigate = useNavigate()
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  // Form states
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [jobdesc, setJobdesc] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')

  useEffect(() => {
    document.title = 'NextTask | Daftar Akun'
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await authService.register({
        name,
        email,
        password,
        jobdesc: jobdesc || undefined,
        phone: phone || undefined,
      })

      // Save token and user to localStorage
      localStorage.setItem('token', response.data.access_token)
      localStorage.setItem('user', JSON.stringify(response.data.user))

      // Redirect to login page with success message
      navigate('/login', {
        state: {
          registered: true,
          email: email,
        },
      })
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string; data?: Record<string, string[]> } } }
      const responseData = axiosError.response?.data

      if (responseData?.data) {
        // Validation errors
        const validationErrors = Object.values(responseData.data).flat()
        setError(validationErrors[0] || 'Validasi gagal')
      } else {
        setError(responseData?.message || 'Registrasi gagal. Silakan coba lagi.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const handleGoogleLogin = async () => {
    try {
      const response = await authService.googleRedirect()
      window.location.href = response.data.redirect_url
    } catch (err) {
      setError('Gagal redirect ke Google. Silakan coba lagi.')
    }
  }

  return (
    <AuthLayout maxWidth={480}>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Buat Akun Baru</h5>
        <p className="text-muted small mb-0">Mulai kelola tugas dan target Anda hari ini.</p>
      </div>

      {error && (
        <div className="alert alert-danger py-2 px-3 mb-3">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="name" className="form-label fw-medium small">
            Nama Lengkap
          </label>
          <input
            type="text"
            className="form-control form-control-lg fs-6"
            id="name"
            placeholder="Masukkan nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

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

        <div className="row">
          <div className="col-md-6 mb-3">
            <label htmlFor="jobdesc" className="form-label fw-medium small">
              Pekerjaan (Jobdesc)
            </label>
            <input
              type="text"
              className="form-control form-control-lg fs-6"
              id="jobdesc"
              placeholder="Contoh: Programmer"
              value={jobdesc}
              onChange={(e) => setJobdesc(e.target.value)}
            />
          </div>
          <div className="col-md-6 mb-3">
            <label htmlFor="phone" className="form-label fw-medium small">
              No. HP (WhatsApp)
            </label>
            <input
              type="tel"
              className="form-control form-control-lg fs-6"
              id="phone"
              placeholder="081234567890"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="mb-3">
          <label htmlFor="password" className="form-label fw-medium small mb-0">
            Password
          </label>
          <input
            type="password"
            className="form-control form-control-lg fs-6 mt-1"
            id="password"
            placeholder="Buat password minimal 8 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
          />
        </div>

        <div className="d-grid gap-2 mt-4">
          <button type="submit" className="btn btn-primary btn-lg fs-6 fw-medium" disabled={isLoading}>
            {isLoading ? (
              <>
                <span className="spinner-border spinner-border-sm me-2"></span>
                Memuat...
              </>
            ) : (
              'Daftar Akun'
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
          Daftar dengan Google
        </button>
      </div>

      <div className="text-center mt-4 pt-2">
        <p className="text-muted small mb-0">
          Sudah punya akun?{' '}
          <Link to="/login" className="text-primary fw-medium text-decoration-none">
            Masuk di sini
          </Link>
        </p>
      </div>
    </AuthLayout>
  )
}
