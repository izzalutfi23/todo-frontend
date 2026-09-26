import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/dashboard', icon: 'bi-grid-fill', label: 'Beranda' },
  { path: '/target', icon: 'bi-bullseye', label: 'Target' },
  { path: '/tasks', icon: 'bi-list-task', label: 'Tugas' },
  { path: '/notes', icon: 'bi-journal-text', label: 'Catatan' },
]

export default function BottomNav() {
  const location = useLocation()

  return (
    <nav className="bottom-nav shadow-lg">
      {navItems.map((item) => (
        <Link
          key={item.path}
          to={item.path}
          className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
        >
          <i className={`bi ${item.icon} nav-icon`}></i>
          <span className="nav-label">{item.label}</span>
        </Link>
      ))}
    </nav>
  )
}
