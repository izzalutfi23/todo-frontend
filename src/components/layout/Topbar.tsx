import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

interface TopbarProps {
  title: string
}

export default function Topbar({ title }: TopbarProps) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header
      className="topbar-mobile d-flex justify-content-between align-items-center px-3 bg-white shadow-sm sticky-top"
      style={{ paddingTop: '16px', paddingBottom: '16px' }}
    >
      {/* Brand Mobile (Hanya muncul di layar kecil) */}
      <div className="mobile-brand d-none" style={{ padding: 0 }}>
        <Link to="/dashboard" className="text-dark text-decoration-none">
          <img src="/img/todo-full.png" alt="Logo" width="115" />
        </Link>
      </div>

      <div className="d-none d-md-block">
        <h5 className="mb-0 fw-bold">{title}</h5>
      </div>

      {/* Profile Dropdown */}
      <div className="dropdown">
        <button
          className="d-flex align-items-center text-dark text-decoration-none dropdown-toggle border-0 bg-transparent"
          type="button"
          id="dropdownUser"
          data-bs-toggle="dropdown"
          aria-expanded="false"
        >
          <img
            src={user?.photo || '/img/avatar.jpg'}
            alt={user?.name || 'User'}
            width="36"
            height="36"
            className="rounded-circle border me-2 object-fit-cover"
          />
          <div className="d-none d-sm-block text-start lh-sm">
            <strong className="d-block small">{user?.name || 'User'}</strong>
            <span className="text-muted" style={{ fontSize: '0.75rem' }}>{user?.jobdesc || ''}</span>
          </div>
        </button>
        <ul className="dropdown-menu dropdown-menu-end shadow border-0 mt-2" aria-labelledby="dropdownUser">
          <li>
            <Link className="dropdown-item" to="/profile">
              <i className="bi bi-person me-2"></i>Profil Saya
            </Link>
          </li>
          <li>
            <Link className="dropdown-item" to="/settings">
              <i className="bi bi-gear me-2"></i>Pengaturan
            </Link>
          </li>
          <li><hr className="dropdown-divider" /></li>
          <li>
            <button className="dropdown-item text-danger" onClick={handleLogout}>
              <i className="bi bi-box-arrow-right me-2"></i>Keluar
            </button>
          </li>
        </ul>
      </div>
    </header>
  )
}
