import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Task } from '../../types/task'
import type { TaskStatus } from '../../constants/status'

interface TaskMenuProps {
  task: Task
  onOpenDetail: (task: Task) => void
  onEdit: (task: Task) => void
  onStatusChange: (task: Task, status: TaskStatus) => void
  onArchive: (task: Task) => void
  onDelete: (task: Task) => void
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

export default function TaskMenu({
  task,
  onOpenDetail,
  onEdit,
  onStatusChange,
  onArchive,
  onDelete,
}: TaskMenuProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<MenuPosition | null>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const openedAtRef = useRef(0)
  const menuId = useId()

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) {
      window.setTimeout(() => triggerRef.current?.focus(), 0)
    }
  }, [])

  const openMenu = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return

    const rect = trigger.getBoundingClientRect()
    const menuWidth = 216
    const margin = 8
    const estimatedHeight = 280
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
    openedAtRef.current = performance.now()
    setOpen(true)
  }, [])

  useEffect(() => {
    if (!open) return

    const focusTimer = window.setTimeout(() => {
      menuRef.current
        ?.querySelector<HTMLButtonElement>('[role="menuitem"]')
        ?.focus()
    }, 0)

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return
      close()
    }

    const handleViewportChange = () => {
      // Abaikan event scroll/resize yang masih bagian dari klik pembuka
      // agar menu tidak langsung tertutup saat browser menggulir trigger ke layar.
      if (performance.now() - openedAtRef.current < 250) return
      close()
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('resize', handleViewportChange)
    window.addEventListener('scroll', handleViewportChange, true)

    return () => {
      window.clearTimeout(focusTimer)
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('resize', handleViewportChange)
      window.removeEventListener('scroll', handleViewportChange, true)
    }
  }, [open, close])

  const runAction = (action: () => void) => {
    setOpen(false)
    triggerRef.current?.focus()
    action()
  }

  const statusAction =
    task.status === 'todo'
      ? {
          label: 'Mulai dikerjakan',
          icon: 'bi-play-circle',
          next: 'in_progress' as const,
        }
      : task.status === 'in_progress'
        ? {
            label: 'Tandai selesai',
            icon: 'bi-check-circle',
            next: 'done' as const,
          }
        : {
            label: 'Buka kembali',
            icon: 'bi-arrow-counterclockwise',
            next: 'todo' as const,
          }

  const entries: MenuEntry[] = [
    {
      key: 'status',
      label: statusAction.label,
      icon: statusAction.icon,
      onSelect: () => onStatusChange(task, statusAction.next),
    },
    {
      key: 'detail',
      label: 'Buka detail',
      icon: 'bi-arrows-angle-expand',
      onSelect: () => onOpenDetail(task),
    },
    {
      key: 'edit',
      label: 'Edit',
      icon: 'bi-pencil',
      onSelect: () => onEdit(task),
    },
    ...(task.status === 'done'
      ? [
          {
            key: 'archive',
            label: 'Arsipkan',
            icon: 'bi-archive',
            onSelect: () => onArchive(task),
          } satisfies MenuEntry,
        ]
      : []),
    { key: 'divider', divider: true },
    {
      key: 'delete',
      label: 'Hapus',
      icon: 'bi-trash',
      danger: true,
      onSelect: () => onDelete(task),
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
    <div className="nt-task-menu">
      <button
        ref={triggerRef}
        type="button"
        className="nt-icon-btn nt-task-menu__trigger"
        aria-label={`Aksi untuk ${task.title}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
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
              className="nt-task-menu-pop"
              role="menu"
              aria-label={`Aksi untuk ${task.title}`}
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
