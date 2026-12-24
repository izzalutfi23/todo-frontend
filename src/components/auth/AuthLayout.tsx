import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

interface AuthLayoutProps {
  children: ReactNode
  maxWidth?: number
}

const features = [
  { icon: 'bi-sun', text: 'Fokus hari ini tanpa tenggelam di daftar' },
  { icon: 'bi-bullseye', text: 'Target yang terukur dan mudah dipantau' },
  { icon: 'bi-journal-text', text: 'Catatan yang tetap terhubung dengan konteks' },
]

export default function AuthLayout({ children, maxWidth = 430 }: AuthLayoutProps) {
  return (
    <div className="nt-auth">
      <aside className="nt-auth-brand" aria-label="Tentang NextTask">
        <span className="nt-auth-brand__orb nt-auth-brand__orb--one" aria-hidden="true" />
        <span className="nt-auth-brand__orb nt-auth-brand__orb--two" aria-hidden="true" />

        <div className="nt-auth-brand__inner">
          <Link to="/login" className="nt-auth-brand__logo" aria-label="NextTask">
            <img src="/img/todo-logo.png" alt="NextTask" width={480} height={151} />
          </Link>

          <p className="nt-auth-brand__title">Rapi, berwarna, bertenaga.</p>
          <p className="nt-auth-brand__text">
            Satu ruang kerja untuk target, tugas, dan catatan. Warna membantu kamu melihat
            prioritas, bukan menenggelamkan fokus.
          </p>

          <ul className="nt-auth-brand__features">
            {features.map((feature) => (
              <li key={feature.text}>
                <i className={`bi ${feature.icon}`} aria-hidden="true" />
                <span>{feature.text}</span>
              </li>
            ))}
          </ul>

          <p className="nt-auth-brand__footer">NextTask · ruang kerja pribadi yang tetap tenang.</p>
        </div>
      </aside>

      <main className="nt-auth-main">
        <div className="nt-auth-card" style={{ maxWidth: `${maxWidth}px` }}>
          {children}
        </div>
      </main>
    </div>
  )
}
