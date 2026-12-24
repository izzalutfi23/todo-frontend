import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Note } from '../../types/note'

interface NoteMenuProps {
  note: Note
  onOpenDetail: (note: Note) => void
  onEdit: (note: Note) => void
  onTogglePin: (note: Note) => void
  onArchive: (note: Note) => void
  onDelete: (note: Note) => void
  disabled?: boolean
}

interface MenuPosition {
  left: number
  top?: number
  bottom?: number
}

type MenuEntry =
  | {
      key: string
      label: string
      icon: string
      danger?: boolean
      onSelect: () => void
    }
  | { key: string; divider: true }

export default function NoteMenu({
  note,
  onOpenDetail,
  onEdit,
  onTogglePin,
  onArchive,
  onDelete,
  disabled = false,
}: NoteMenuProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  const label = note.title || 'catatan tanpa judul'

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0)
    }
  }, [])

  const positionMenu = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return false

    const rect = trigger.getBoundingClientRect()

    const menuWidth = 216
    const margin = 8
    const estimatedHeight = 300
    const left = Math.min(
      Math.max(rect.right - menuWidth, margin),
      Math.max(margin, window.innerWidth - menuWidth - margin),
    )
    const openUp =
      rect.bottom + estimatedHeight + margin > window.innerHeight &&
      rect.top > estimatedHeight

    setPosition(
      openUp
        ? { left, bottom: window.innerHeight - rect.top + 6 }
        : { left, top: rect.bottom + 6 },
    )
    return true
  }, [])

  const openMenu = useCallback(() => {
    if (!positionMenu()) return
    setOpen(true)
  }, [positionMenu])

  useEffect(() => {
    if (!open) return

    const focusTimer = window.setTimeout(() => {
      menuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
        ?.focus({ preventScroll: true })
    }, 0)

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      close()
    }

    // Ikuti posisi trigger saat halaman bergulir (mis. karena fokus keyboard
    // memicu smooth scroll) alih-alih langsung menutup menu.
    let frame = 0
    const handleViewportChange = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        positionMenu()
      })
    }

    // Scroll yang jelas berasal dari pengguna menutup menu; scroll programatik
    // dari fokus keyboard tidak.
    const handleUserScroll = () => close()
    const handleUserKeyScroll = (event: KeyboardEvent) => {
      if (event.key === 'PageDown' || event.key === 'PageUp' || event.key === ' ') {
        close()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)
    window.addEventListener('wheel', handleUserScroll, { passive: true })
    window.addEventListener('touchmove', handleUserScroll, { passive: true })
    window.addEventListener('keydown', handleUserKeyScroll)

    return () => {
      window.clearTimeout(focusTimer)
      if (frame) window.cancelAnimationFrame(frame)
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
      window.removeEventListener('wheel', handleUserScroll)
      window.removeEventListener('touchmove', handleUserScroll)
      window.removeEventListener('keydown', handleUserKeyScroll)
    }
  }, [open, close, positionMenu])

  const runAction = (action: () => void) => {
    setOpen(false)
    triggerRef.current?.focus()
    action()
  }

  const entries: MenuEntry[] = [
    {
      key: 'detail',
      label: 'Lihat',
      icon: 'bi-eye',
      onSelect: () => onOpenDetail(note),
    },
    {
      key: 'edit',
      label: 'Edit',
      icon: 'bi-pencil',
      onSelect: () => onEdit(note),
    },
    {
      key: 'pin',
      label: note.is_pinned ? 'Lepas sematan' : 'Sematkan',
      icon: note.is_pinned ? 'bi-pin-angle-fill' : 'bi-pin',
      onSelect: () => onTogglePin(note),
    },
    {
      key: 'archive',
      label: 'Arsipkan',
      icon: 'bi-archive',
      onSelect: () => onArchive(note),
    },
    { key: 'divider', divider: true },
    {
      key: 'delete',
      label: 'Hapus',
      icon: 'bi-trash',
      danger: true,
      onSelect: () => onDelete(note),
    },
  ]

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [],
    )
    if (items.length === 0) return

    const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)

    if (event.key === 'Escape') {
      event.preventDefault()
      close(true)
      return
    }

    if (event.key === 'Tab') {
      event.preventDefault()
      close(true)
      return
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const direction = event.key === 'ArrowDown' ? 1 : -1
      const nextIndex = (currentIndex + direction + items.length) % items.length
      items[nextIndex]?.focus()
      return
    }

    if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
      return
    }

    if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    }
  }

  return (
    <div className="nt-note-menu">
      <button
        ref={triggerRef}
        type="button"
        className="nt-icon-btn nt-note-menu__trigger"
        aria-label={`Aksi untuk ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={() => {
          if (open) close()
          else openMenu()
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault()
            if (!open) openMenu()
          }
        }}
      >
        <i className="bi bi-three-dots" aria-hidden="true" />
      </button>

      {open && position
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              className="nt-note-menu-pop"
              role="menu"
              aria-label={`Aksi untuk ${label}`}
              style={{ left: position.left, top: position.top, bottom: position.bottom }}
              onKeyDown={handleMenuKeyDown}
            >
              {entries.map((entry) =>
                'divider' in entry ? (
                  <hr key={entry.key} className="nt-menu__divider" />
                ) : (
                  <button
                    key={entry.key}
                    type="button"
                    role="menuitem"
                    className={`nt-menu__item${entry.danger ? ' nt-menu__item--danger' : ''}`}
                    onClick={() => runAction(entry.onSelect)}
                  >
                    <i className={`bi ${entry.icon}`} aria-hidden="true" />
                    {entry.label}
                  </button>
                ),
              )}
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
