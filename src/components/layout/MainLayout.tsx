import { useEffect, useState, type ReactNode } from 'react'
import Sidebar from './Sidebar'
import Topbar from './Topbar'
import BottomNav from './BottomNav'
import QuickAdd from './QuickAdd'
import ShortcutDialog from './ShortcutDialog'

interface MainLayoutProps {
  children: ReactNode
  title: string
}

function isTypingTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName.toLowerCase()
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  )
}

export default function MainLayout({ children, title }: MainLayoutProps) {
  const [quickAddOpen, setQuickAddOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return

      // Jangan buka dialog baru saat salah satu dialog sudah aktif.
      if (quickAddOpen || shortcutsOpen) return

      if (event.key === 'n' || event.key === 'N') {
        event.preventDefault()
        setQuickAddOpen(true)
      }

      if (event.key === '?') {
        event.preventDefault()
        setShortcutsOpen(true)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [quickAddOpen, shortcutsOpen])

  // Tombol "Tambah tugas" di header band halaman dapat membuka dialog
  // tanpa perlu meneruskan callback lewat banyak lapisan.
  useEffect(() => {
    const handleOpenQuickAdd = () => setQuickAddOpen(true)
    window.addEventListener('quickadd:open', handleOpenQuickAdd)
    return () => window.removeEventListener('quickadd:open', handleOpenQuickAdd)
  }, [])

  return (
    <div className="nt-app">
      <a className="nt-skip-link" href="#nt-main-content">
        Lewati ke konten utama
      </a>

      <Sidebar onShortcuts={() => setShortcutsOpen(true)} />

      <main className="nt-main" id="nt-main-content" tabIndex={-1}>
        <Topbar
          title={title}
          onShortcuts={() => setShortcutsOpen(true)}
        />
        <div className="nt-page-container">{children}</div>
      </main>

      <BottomNav onQuickAdd={() => setQuickAddOpen(true)} />

      {quickAddOpen ? <QuickAdd open onClose={() => setQuickAddOpen(false)} /> : null}
      <ShortcutDialog open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
    </div>
  )
}
