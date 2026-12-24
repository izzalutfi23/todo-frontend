import { useEffect, useId, useRef, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  children: ReactNode
  footer?: ReactNode
  initialFocusRef?: RefObject<HTMLElement | null>
  className?: string
}

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * Panel detail dari kanan (desktop) / bottom sheet (mobile).
 * Fokus dikunci di dalam panel, Escape menutup, fokus kembali ke pemicu.
 */
export default function Drawer({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  initialFocusRef,
  className = '',
}: DrawerProps) {
  const drawerRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTarget =
      initialFocusRef?.current ||
      drawerRef.current?.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ||
      drawerRef.current

    window.setTimeout(() => focusTarget?.focus(), 0)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }

      if (event.key !== 'Tab' || !drawerRef.current) return

      const focusable = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
      ).filter((element) => element.offsetParent !== null || element === document.activeElement)

      if (focusable.length === 0) {
        event.preventDefault()
        drawerRef.current.focus()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus?.()
    }
  }, [open, initialFocusRef])

  if (!open) return null

  return createPortal(
    <div
      className="nt-drawer-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div
        ref={drawerRef}
        className={`nt-drawer ${className}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
      >
        <div className="nt-drawer__header">
          <div>
            <h2 className="nt-drawer__title" id={titleId}>
              {title}
            </h2>
            {description ? (
              <p className="nt-drawer__description" id={descriptionId}>
                {description}
              </p>
            ) : null}
          </div>
          <button type="button" className="nt-icon-btn" onClick={onClose} aria-label="Tutup detail">
            <i className="bi bi-x-lg" aria-hidden="true" />
          </button>
        </div>

        <div className="nt-drawer__body">{children}</div>

        {footer ? <div className="nt-drawer__footer">{footer}</div> : null}
      </div>
    </div>,
    document.body,
  )
}
