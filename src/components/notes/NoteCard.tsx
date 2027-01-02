import type { Note } from '../../types/note'
import { formatRelativeTime } from '../../utils/date'
import { getSingleNoteUrl, normalizeNoteText } from '../../utils/note'
import NoteMenu from './NoteMenu'

interface NoteCardProps {
  note: Note
  onOpen: (note: Note) => void
  onEdit: (note: Note) => void
  onTogglePin: (note: Note) => void
  onArchive: (note: Note) => void
  onDelete: (note: Note) => void
  pending?: boolean
}

export default function NoteCard({
  note,
  onOpen,
  onEdit,
  onTogglePin,
  onArchive,
  onDelete,
  pending = false,
}: NoteCardProps) {
  const title = note.title || 'Tanpa judul'
  const updated = formatRelativeTime(note.updated_at)
  const updatedLabel =
    updated === 'Baru saja'
      ? 'Baru saja diperbarui'
      : `Diperbarui ${updated.charAt(0).toLowerCase()}${updated.slice(1)}`
  const preview = normalizeNoteText(note.body).replace(/\s+/g, ' ').trim()
  const noteUrl = getSingleNoteUrl(preview)

  const handleOpen = () => {
    if (noteUrl) {
      window.open(noteUrl, '_blank', 'noopener,noreferrer')
      return
    }
    onOpen(note)
  }

  return (
    <article className={`nt-note-card${note.is_pinned ? ' is-pinned' : ''}`} data-note-id={note.id}>
      <button
        type="button"
        className="nt-note-card__open"
        onClick={handleOpen}
      >
        <span className="nt-sr-only">
          {noteUrl ? 'Buka tautan: ' : 'Buka detail catatan: '}
        </span>
        {note.is_pinned || note.target ? (
          <span className="nt-note-card__top">
            {note.is_pinned ? (
              <span className="nt-note-chip nt-note-chip--pin">
                <i className="bi bi-pin-angle-fill" aria-hidden="true" />
                <span>Tersemat</span>
              </span>
            ) : null}
            {note.target ? (
              <span className="nt-note-chip">
                <i className="bi bi-bullseye" aria-hidden="true" />
                <span>{note.target.title}</span>
              </span>
            ) : null}
          </span>
        ) : null}

        <span className="nt-note-card__title">{title}</span>
        <span
          className={`nt-note-card__body${preview ? '' : ' is-empty'}${
            noteUrl ? ' is-link' : ''
          }`}
        >
          {preview || 'Tidak ada isi.'}
          {noteUrl ? <i className="bi bi-box-arrow-up-right" aria-hidden="true" /> : null}
        </span>

        <span className="nt-note-card__footer">
          <i className="bi bi-clock" aria-hidden="true" />
          {updatedLabel}
        </span>
      </button>

      <NoteMenu
        note={note}
        onOpenDetail={onOpen}
        onEdit={onEdit}
        onTogglePin={onTogglePin}
        onArchive={onArchive}
        onDelete={onDelete}
        disabled={pending}
      />
    </article>
  )
}
