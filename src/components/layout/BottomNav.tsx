import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/dashboard', icon: 'bi-grid', label: 'Beranda' },
  { path: '/target', icon: 'bi-bullseye', label: 'Target' },
  { path: '/tasks', icon: 'bi-list-task', label: 'Tugas' },
  { path: '/notes', icon: 'bi-journal-text', label: 'Catatan' },
]

interface BottomNavProps {
  onQuickAdd: () => void
}

function isActive(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

export default function BottomNav({ onQuickAdd }: BottomNavProps) {
  const location = useLocation()

  return (
    <>
      <nav className="nt-bottom-nav" aria-label="Navigasi bawah">
        {navItems.map((item) => {
          const active = isActive(location.pathname, item.path)
          return (
            <Link
              key={item.path}
              to={item.path}
              className={`nt-bottom-nav__item ${active ? 'nt-bottom-nav__item--active' : ''}`}
              aria-current={active ? 'page' : undefined}
            >
              <i className={`bi ${item.icon}`} aria-hidden="true" />
              <span>{item.label}</span>
            </Link>
          )
        })}
      </nav>

      <button
        type="button"
        className="nt-fab"
        onClick={onQuickAdd}
        aria-label="Tambah tugas cepat"
      >
        <i className="bi bi-plus-lg" aria-hidden="true" />
      </button>
    </>
  )
}
