import { Link, useLocation } from 'react-router-dom'

const navItems = [
  { path: '/dashboard', icon: 'bi-grid', label: 'Dashboard' },
  { path: '/target', icon: 'bi-bullseye', label: 'Target' },
  { path: '/tasks', icon: 'bi-list-task', label: 'Tugas' },
  { path: '/notes', icon: 'bi-journal-text', label: 'Catatan' },
]

export default function Sidebar() {
  const location = useLocation()

  return (
    <aside className="sidebar d-none d-md-flex flex-column p-3 shadow-sm">
      <Link
        to="/dashboard"
        className="d-flex align-items-center text-dark text-decoration-none"
        style={{ marginTop: '-20px' }}
      >
        <img src="/img/todo-full.png" alt="Logo" width="160" />
      </Link>

      <ul className="nav nav-pills flex-column mb-auto">
        {navItems.map((item) => (
          <li className="nav-item mb-1" key={item.path}>
            <Link
              to={item.path}
              className={`nav-link fw-medium ${location.pathname === item.path ? 'active' : 'text-dark'}`}
            >
              <i className={`bi ${item.icon} me-2`}></i>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  )
}
