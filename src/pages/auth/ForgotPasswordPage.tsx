import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { authService } from '../../services/auth'

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    document.title = 'NextTask | Lupa Password'
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError('')

    try {
      await authService.forgotPassword({ email })
      setIsSuccess(true)
    } catch (err: unknown) {
      const axiosError = err as { response?: { data?: { message?: string; data?: Record<string, string[]> } } }
      const responseData = axiosError.response?.data

      if (responseData?.data?.email) {
        setError(responseData.data.email[0])
      } else {
        setError(responseData?.message || 'Gagal mengirim tautan reset. Silakan coba lagi.')
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <AuthLayout>
      <div className="text-center mb-4">
        <h5 className="fw-bold">Lupa Password?</h5>
        <p className="text-muted small mb-0">
          {isSuccess
            ? 'Cek email Anda untuk tautan reset password.'
            : 'Masukkan email Anda untuk menerima tautan reset password.'}
        </p>
      </div>

      {error && (
        <div className="alert alert-danger py-2 px-3 mb-3">
          <i className="bi bi-exclamation-circle me-2"></i>
          {error}
        </div>
      )}

      {isSuccess ? (
        <div className="text-center">
          <div className="text-success mb-3">
            <i className="bi bi-check-circle-fill" style={{ fontSize: '3rem' }}></i>
          </div>
          <p className="text-muted small mb-4">
            Tautan reset password telah dikirim ke <strong>{email}</strong>.<br />
            Silakan cek inbox atau folder spam email Anda.
          </p>
          <div className="d-grid">
            <Link to="/login" className="btn btn-primary btn-lg fs-6 fw-medium">
              Kembali ke Halaman Masuk
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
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

          <div className="d-grid gap-2">
            <button
              type="submit"
              className="btn btn-primary btn-lg fs-6 fw-medium"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2"></span>
                  Mengirim...
                </>
              ) : (
                'Kirim Tautan Reset'
              )}
            </button>
          </div>
        </form>
      )}

      <div className="text-center mt-4 pt-2">
        <Link
          to="/login"
          className="text-muted small fw-medium text-decoration-none"
        >
          <i className="bi bi-arrow-left me-1"></i>
          Kembali ke halaman Masuk
        </Link>
      </div>
    </AuthLayout>
  )
}
