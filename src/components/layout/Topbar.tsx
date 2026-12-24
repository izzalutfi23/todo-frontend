import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../ui/Avatar'
import LogoutDialog from './LogoutDialog'

interface TopbarProps {
  title: string
  onShortcuts: () => void
}

export default function Topbar({ title, onShortcuts }: TopbarProps) {
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!menuOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  return (
    <>
      <header className="nt-topbar">
        <div className="nt-topbar__left">
          <Link to="/dashboard" className="nt-topbar__mobile-brand" aria-label="NextTask — ke Dashboard">
            <img src="/img/todo-mark.png" alt="" width={32} height={32} />
            <span className="nt-topbar__brand-text">NextTask</span>
          </Link>
          <h1 className="nt-topbar__title">{title}</h1>
        </div>

        <div className="nt-topbar__actions">
          <div className="nt-user-menu" ref={menuRef}>
            <button
              type="button"
              className="nt-user-menu__trigger"
              onClick={() => setMenuOpen((current) => !current)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-label="Menu pengguna"
            >
              <Avatar src={user?.photo} name={user?.name} size="md" />
              <span className="nt-user-menu__meta">
                <span className="nt-user-menu__name">{user?.name || 'Pengguna'}</span>
                <span className="nt-user-menu__role">{user?.jobdesc || 'Anggota NextTask'}</span>
              </span>
              <i className="bi bi-chevron-down nt-user-menu__chevron" aria-hidden="true" />
            </button>

            {menuOpen ? (
              <div className="nt-menu" role="menu" aria-label="Menu pengguna">
                <Link to="/profile" className="nt-menu__item" role="menuitem">
                  <i className="bi bi-person" aria-hidden="true" />
                  Profil Saya
                </Link>
                <button
                  type="button"
                  className="nt-menu__item"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onShortcuts()
                  }}
                >
                  <i className="bi bi-keyboard" aria-hidden="true" />
                  Pintasan Keyboard
                </button>
                <hr className="nt-menu__divider" />
                <button
                  type="button"
                  className="nt-menu__item nt-menu__item--danger"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    setLogoutOpen(true)
                  }}
                >
                  <i className="bi bi-box-arrow-right" aria-hidden="true" />
                  Keluar
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      <LogoutDialog open={logoutOpen} onClose={() => setLogoutOpen(false)} />
    </>
  )
}
