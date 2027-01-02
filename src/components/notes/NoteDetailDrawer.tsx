import { useEffect, useState } from 'react'
import Drawer from '../ui/Drawer'
import Button from '../ui/Button'
import Skeleton from '../ui/Skeleton'
import { noteService } from '../../services/note'
import type { Note } from '../../types/note'
import { getApiError } from '../../utils/apiError'
import { formatLongDate, formatRelativeTime } from '../../utils/date'
import { normalizeNoteText, splitNoteLinks } from '../../utils/note'

interface NoteDetailDrawerProps {
  note: Note
  onClose: () => void
  onEdit: (note: Note) => void
  onTogglePin: (note: Note) => Promise<Note | null>
  onArchive: (note: Note) => void
  onDelete: (note: Note) => void
}

export default function NoteDetailDrawer({
  note,
  onClose,
  onEdit,
  onTogglePin,
  onArchive,
  onDelete,
}: NoteDetailDrawerProps) {
  const [fresh, setFresh] = useState<Note | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [isPinning, setIsPinning] = useState(false)

  useEffect(() => {
    let cancelled = false

    // Ditunda satu tick agar pemuatan detail tidak memicu cascading render.
    const timer = window.setTimeout(() => {
      const load = async () => {
        try {
          const response = await noteService.getNote(note.id)
          if (cancelled) return
          setFresh(response.data)
          setLoadError('')
        } catch (err) {
          if (cancelled) return
          setLoadError(getApiError(err, 'Data mungkin belum terbaru.'))
        } finally {
          if (!cancelled) setIsLoading(false)
        }
      }

      void load()
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [note.id, reloadToken])

  const view = fresh ?? note
  const title = view.title || 'Tanpa judul'
  const body = normalizeNoteText(view.body).trim()
  const bodySegments = splitNoteLinks(body)
  const updated = formatRelativeTime(view.updated_at)

  const handleTogglePin = async () => {
    if (isPinning) return

    const previous = view
    setIsPinning(true)
    setFresh({ ...view, is_pinned: !view.is_pinned })

    const updatedNote = await onTogglePin(view)
    if (updatedNote) {
      setFresh(updatedNote)
    } else {
      setFresh(previous)
    }

    setIsPinning(false)
  }

  return (
    <Drawer
      open
      onClose={onClose}
      title={title}
      description={`Catatan${view.is_pinned ? ' · Tersemat' : ''}${
        updated ? ` · Diperbarui ${updated.charAt(0).toLowerCase()}${updated.slice(1)}` : ''
      }`}
      footer={
        <div className="nt-note-detail__actions">
          <Button
            variant="ghost"
            className="nt-note-detail__delete"
            icon="bi-trash"
            onClick={() => onDelete(view)}
          >
            Hapus
          </Button>
          <div className="nt-note-detail__actions-end">
            <Button
              variant="ghost"
              icon={view.is_pinned ? 'bi-pin-angle-fill' : 'bi-pin'}
              loading={isPinning}
              loadingText="Menyimpan…"
              onClick={() => {
                void handleTogglePin()
              }}
            >
              {view.is_pinned ? 'Lepas sematan' : 'Sematkan'}
            </Button>
            <Button variant="ghost" icon="bi-archive" onClick={() => onArchive(view)}>
              Arsipkan
            </Button>
            <Button variant="secondary" icon="bi-pencil" onClick={() => onEdit(view)}>
              Edit
            </Button>
          </div>
        </div>
      }
    >
      <span className="nt-sr-only" role="status">
        {isLoading ? 'Memuat detail terbaru…' : ''}
      </span>

      {loadError ? (
        <div className="nt-alert nt-alert--info nt-note-detail__alert" role="status">
          <i className="bi bi-info-circle" aria-hidden="true" />
          <span>
            Data mungkin belum terbaru.
            {loadError !== 'Data mungkin belum terbaru.' ? ` ${loadError}` : ''}
          </span>
          <button
            type="button"
            className="nt-link-btn"
            onClick={() => {
              setIsLoading(true)
              setLoadError('')
              setReloadToken((current) => current + 1)
            }}
          >
            Coba lagi
          </button>
        </div>
      ) : null}

      {isLoading ? (
        <div className="nt-note-detail__loading" aria-hidden="true">
          <Skeleton width="100%" height="14px" radius="6px" />
          <Skeleton width="92%" height="14px" radius="6px" />
          <Skeleton width="64%" height="14px" radius="6px" />
        </div>
      ) : null}

      <div className="nt-note-detail__chips">
        {view.is_pinned ? (
          <span className="nt-note-chip nt-note-chip--pin">
            <i className="bi bi-pin-angle-fill" aria-hidden="true" />
            <span>Tersemat</span>
          </span>
        ) : null}
        {view.target ? (
          <span className="nt-note-chip">
            <i className="bi bi-bullseye" aria-hidden="true" />
            <span>{view.target.title}</span>
          </span>
        ) : null}
      </div>

      <div className={`nt-note-detail__body${body ? '' : ' is-empty'}`}>
        {body
          ? bodySegments.map((segment, index) =>
              segment.type === 'link' ? (
                <a
                  key={`${index}-${segment.href}`}
                  className="nt-note-link"
                  href={segment.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {segment.text}
                </a>
              ) : (
                <span key={index}>{segment.text}</span>
              ),
            )
          : 'Tidak ada isi catatan.'}
      </div>

      <dl className="nt-detail__list">
        <div className="nt-detail__row">
          <dt>Target</dt>
          <dd>
            {view.target ? (
              <span className="nt-note-detail__target">
                <i className="bi bi-bullseye" aria-hidden="true" />
                {view.target.title}
              </span>
            ) : (
              'Tanpa target'
            )}
          </dd>
        </div>
        <div className="nt-detail__row">
          <dt>Dibuat</dt>
          <dd>{formatLongDate(view.created_at)}</dd>
        </div>
        <div className="nt-detail__row">
          <dt>Diperbarui</dt>
          <dd>{formatRelativeTime(view.updated_at)}</dd>
        </div>
      </dl>
    </Drawer>
  )
}
