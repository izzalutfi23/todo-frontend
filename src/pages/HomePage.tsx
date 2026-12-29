import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const features = [
  {
    icon: 'bi-bullseye',
    title: 'Target terukur',
    text: 'Tetapkan target yang jelas dan pantau progresnya tanpa ribet.',
  },
  {
    icon: 'bi-check2-square',
    title: 'Tugas harian',
    text: 'Kelola tugas dengan prioritas, tenggat, dan tampilan yang mudah dipindai.',
  },
  {
    icon: 'bi-journal-text',
    title: 'Catatan kontekstual',
    text: 'Simpan catatan yang tetap terhubung dengan target dan tugasmu.',
  },
]

export default function HomePage() {
  const { isAuthenticated } = useAuth()

  useEffect(() => {
    document.title = 'NextTask | Ruang kerja pribadi untuk target, tugas, dan catatan'
  }, [])

  return (
    <div className="nt-public">
      <header className="nt-public-header">
        <Link to="/" className="nt-public-brand" aria-label="NextTask">
          <img src="/img/todo-logo.png" alt="NextTask" width={480} height={151} />
        </Link>

        <nav className="nt-public-nav" aria-label="Navigasi utama">
          {isAuthenticated ? (
            <Link to="/dashboard" className="nt-btn nt-btn--primary">
              Ke Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="nt-btn nt-btn--secondary">
                Masuk
              </Link>
              <Link to="/register" className="nt-btn nt-btn--primary">
                Daftar
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="nt-public-main">
        <section className="nt-public-hero">
          <p className="nt-public-eyebrow">NextTask</p>
          <h1 className="nt-public-title">Rapi, berwarna, bertenaga.</h1>
          <p className="nt-public-lead">
            Satu ruang kerja pribadi untuk target, tugas, dan catatan. NextTask membantu kamu
            melihat prioritas dan menjaga fokus setiap hari.
          </p>

          <div className="nt-public-actions">
            {isAuthenticated ? (
              <Link to="/dashboard" className="nt-btn nt-btn--primary">
                Buka ruang kerja
              </Link>
            ) : (
              <>
                <Link to="/register" className="nt-btn nt-btn--primary">
                  Mulai sekarang
                </Link>
                <Link to="/login" className="nt-btn nt-btn--secondary">
                  Masuk ke akun
                </Link>
              </>
            )}
          </div>
        </section>

        <section className="nt-public-features" aria-label="Fitur NextTask">
          {features.map((feature) => (
            <article key={feature.title} className="nt-public-card">
              <i className={`bi ${feature.icon}`} aria-hidden="true" />
              <h2>{feature.title}</h2>
              <p>{feature.text}</p>
            </article>
          ))}
        </section>
      </main>

      <footer className="nt-public-footer">
        <span>&copy; {new Date().getFullYear()} NextTask</span>
        <nav aria-label="Tautan legal">
          <Link to="/privacy-policy">Kebijakan Privasi</Link>
        </nav>
      </footer>
    </div>
  )
}
