import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import LogoutDialog from './LogoutDialog'

const navItems = [
  { path: '/dashboard', icon: 'bi-grid', label: 'Dashboard' },
  { path: '/target', icon: 'bi-bullseye', label: 'Target' },
  { path: '/tasks', icon: 'bi-list-task', label: 'Tugas' },
  { path: '/notes', icon: 'bi-journal-text', label: 'Catatan' },
]

interface SidebarProps {
  onShortcuts: () => void
}

function isActive(pathname: string, path: string) {
  return pathname === path || pathname.startsWith(`${path}/`)
}

export default function Sidebar({ onShortcuts }: SidebarProps) {
  const { user } = useAuth()
  const location = useLocation()
  const [logoutOpen, setLogoutOpen] = useState(false)

  return (
    <>
      <aside className="nt-sidebar" aria-label="Navigasi utama">
        <Link to="/dashboard" className="nt-sidebar__brand" aria-label="NextTask — ke Dashboard">
          <img src="/img/todo-mark.png" alt="" width={38} height={38} />
          <span className="nt-sidebar__wordmark">NextTask</span>
        </Link>

        <div className="nt-sidebar__section">Ruang Kerja</div>
        <nav>
          <ul className="nt-nav">
            {navItems.map((item) => {
              const active = isActive(location.pathname, item.path)
              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`nt-nav__item ${active ? 'nt-nav__item--active' : ''}`}
                    aria-current={active ? 'page' : undefined}
                    aria-label={item.label}
                    title={item.label}
                  >
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="nt-sidebar__footer">
          <Link to="/profile" className="nt-profile-mini" aria-label="Buka profil">
            <Avatar src={user?.photo} name={user?.name} size="sm" />
            <span className="nt-profile-mini__text">
              <span className="nt-profile-mini__name">{user?.name || 'Pengguna'}</span>
              <span className="nt-profile-mini__meta">{user?.jobdesc || 'Anggota NextTask'}</span>
            </span>
          </Link>

          <div className="nt-sidebar__links">
            <button type="button" className="nt-sidebar__link" onClick={onShortcuts} title="Pintasan Keyboard">
              <i className="bi bi-keyboard" aria-hidden="true" />
              <span>Pintasan</span>
            </button>
            <button
              type="button"
              className="nt-sidebar__link"
              onClick={() => setLogoutOpen(true)}
              title="Keluar"
              aria-label="Keluar dari akun"
            >
              <i className="bi bi-box-arrow-right" aria-hidden="true" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </>
  )
}
