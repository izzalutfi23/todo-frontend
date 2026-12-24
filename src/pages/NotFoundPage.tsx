import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import MainLayout from '../components/layout/MainLayout'
import { useAuth } from '../context/AuthContext'

export default function NotFoundPage() {
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    document.title = 'NextTask | Halaman tidak ditemukan'
  }, [])

  const Heading = (isAuthenticated ? 'h2' : 'h1') as 'h1' | 'h2'

  const content = (
    <div className="nt-notfound">
      <p className="nt-notfound__code">404</p>
      <Heading className="nt-notfound__title">Halaman tidak ditemukan</Heading>
      <p className="nt-notfound__text">
        Alamat yang kamu buka tidak tersedia atau sudah dipindahkan.
      </p>

      <div className="nt-notfound__actions">
        {isAuthenticated ? (
          <>
            <Link to="/dashboard" className="nt-btn nt-btn--primary">
              Ke Dashboard
            </Link>
            <Link to="/tasks" className="nt-btn nt-btn--secondary">
              Buka Tugas
            </Link>
          </>
        ) : (
          <>
            <Link to="/login" className="nt-btn nt-btn--primary">
              Ke halaman masuk
            </Link>
            <Link to="/register" className="nt-btn nt-btn--secondary">
              Buat akun
            </Link>
          </>
        )}
      </div>

      <p className="nt-notfound__hint">
        {isAuthenticated
          ? 'Periksa kembali tautan atau gunakan navigasi yang tersedia.'
          : 'Masuk untuk melanjutkan ke ruang kerja kamu.'}
      </p>
    </div>
  )

  if (isAuthenticated) {
    return <MainLayout title="404">{content}</MainLayout>
  }

  return (
    <main className="nt-notfound-shell">
      <div className="nt-notfound-shell__brand">
        <img src="/img/todo-logo.png" alt="NextTask" width={480} height={151} />
      </div>
      {content}
    </main>
  )
}
